import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { cleanAuthErrorMessage } from "./auth-error-cleanup";

/**
 * Two-step sign-in for the B2B agent portal.
 *
 * Step 1 verifies the email + password on the server and checks the agency status.
 * If MFA is not required, it returns the verified session tokens so the browser can
 * establish the session directly via setSession without redundant password round-trips.
 * If MFA is enabled, a 6-digit code is generated and emailed to the agency.
 */

export const requestAgentLoginCode = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string }) =>
    z.object({ email: z.string().email(), password: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    const email = data.email.trim().toLowerCase();
    const { consumeRateLimit, rateLimitedResponse } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "agent-login", identity: email, limit: 8, windowSeconds: 15 * 60 }))) {
      return rateLimitedResponse();
    }

    // Verify the password with a throwaway, non-persisting Supabase client.
    // The URL and publishable key are not secrets (see client.ts), so they
    // fall back to Rohi's known project values if the env vars are unset.
    const { createClient } = await import("@supabase/supabase-js");
    const KNOWN_SUPABASE_URL = "https://zxcenmkxxshnlawnwans.supabase.co";
    const KNOWN_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_X6BMOYisMY_WPOwdW_g4uA_idu3Gmit";
    // Keep server-side credential verification aligned with the browser client.
    // If the server and browser use different Supabase projects/keys, the browser
    // receives an access token whose JWT signing-key ID is unknown to its API.
    const env = typeof process !== "undefined" ? process.env : undefined;
    // Use the key verified against Rohi's production Supabase project first.
    // Stale deployment environment variables can otherwise override it and
    // cause "Invalid API key" during the initial password sign-in request.
    const rawKey =
      KNOWN_SUPABASE_PUBLISHABLE_KEY ||
      env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env?.VITE_SUPABASE_ANON_KEY ||
      env?.SUPABASE_PUBLISHABLE_KEY ||
      env?.SUPABASE_ANON_KEY;
    const key = rawKey.split(".").length === 3 || rawKey.startsWith("sb_publishable_")
      ? rawKey
      : KNOWN_SUPABASE_PUBLISHABLE_KEY;
    // Keep auth requests on the same verified project as the public key.
    const url = KNOWN_SUPABASE_URL;
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input: RequestInfo | URL, init?: RequestInit) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const { data: signIn, error } = await client.auth.signInWithPassword({ email, password: data.password });
    if (error || !signIn.user) {
      return { ok: false as const, error: cleanAuthErrorMessage(error, "Invalid email or password.") };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!signIn.user.email_confirmed_at || (signIn.user.email ?? "").trim().toLowerCase() !== email) {
      return { ok: false as const, error: "Please verify your email address before signing in." };
    }

    const { data: agent } = await supabaseAdmin
      .from("agents")
      .select("user_id, agency_name, email, status, mfa_enabled")
      .eq("user_id", signIn.user.id)
      .maybeSingle();

    const { data: adminRole } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", signIn.user.id)
      .eq("role", "admin")
      .maybeSingle();
    const isMasterAdmin = !!adminRole;
    if (!agent && !isMasterAdmin) {
      return { ok: false as const, error: "No registered agency account was found for this login." };
    }
    if (agent && (agent.email ?? "").trim().toLowerCase() !== email) {
      return { ok: false as const, error: "Your login email does not match the registered agency profile. Contact support." };
    }
    if (agent && agent.status !== "approved" && !isMasterAdmin) {
      return {
        ok: false as const,
        error:
          agent.status === "rejected"
            ? "Your agency application was not approved. Contact priority desk."
            : "Your agency account is awaiting admin approval.",
      };
    }

    // Login email verification follows each agency's saved MFA preference.
    // Master/admin accounts without an agent row remain protected by OTP.
    const loginMfaEnabled = agent ? agent.mfa_enabled !== false : true;
    if (!loginMfaEnabled) {
      return {
        ok: true as const,
        session: {
          access_token: signIn.session?.access_token ?? "",
          refresh_token: signIn.session?.refresh_token ?? "",
        },
      };
    }

    const { createLoginOtp } = await import("./login-otp.server");
    const otp = await createLoginOtp({
      purpose: "agent",
      subject: signIn.user.id,
      email: agent?.email ?? signIn.user.email ?? email,
      who: agent?.agency_name ?? email,
    });
    if (!otp.sent) {
      return { ok: false as const, error: otp.error ?? "Could not send the verification code. Please try again later." };
    }
    return { ok: true as const, challenge: otp.challenge, maskedEmail: otp.maskedEmail, sent: true as const };
  });

export const verifyAgentLoginCode = createServerFn({ method: "POST" })
  .validator((d: { challenge: string; code: string }) =>
    z.object({ challenge: z.string().uuid(), code: z.string().min(4).max(10) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { consumeLoginOtp } = await import("./login-otp.server");
    const res = await consumeLoginOtp({ challenge: data.challenge, code: data.code, purpose: "agent" });
    if (!res.ok) return { ok: false as const, error: res.error };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const linkRes = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: res.email,
    });
    const tokenHash = linkRes.data?.properties?.hashed_token;
    if (linkRes.error || !tokenHash) {
      return { ok: false as const, error: "A verified session could not be created. Please try again." };
    }

    // Consume the magic link on the server, then allowlist only this OTP-approved
    // Supabase session. A direct password-grant session is not on the allowlist.
    const { data: verified, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
      token_hash: tokenHash,
      type: "magiclink",
    });
    const session = verified.session;
    if (verifyError || !session?.access_token || !session.refresh_token) {
      return { ok: false as const, error: "A verified session could not be created. Please try again." };
    }

    const { registerAgentMfaSession } = await import("./agent-mfa.server");
    await registerAgentMfaSession(session.access_token, res.subject);
    return {
      ok: true as const,
      session: {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      },
    };
  });

export const resendAgentLoginCode = createServerFn({ method: "POST" })
  .validator((d: { challenge: string }) => z.object({ challenge: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("login_otps")
      .select("purpose, subject, email, used_at, expires_at")
      .eq("id", data.challenge)
      .maybeSingle();
    if (
      !row ||
      row.purpose !== "agent" ||
      row.used_at ||
      !row.expires_at ||
      new Date(row.expires_at as string).getTime() <= Date.now()
    ) return { ok: false as const, error: "Please sign in again." };
    const { createLoginOtp } = await import("./login-otp.server");
    const otp = await createLoginOtp({
      purpose: "agent",
      subject: row.subject as string,
      email: row.email as string,
      who: row.email as string,
    });
    if (!otp.sent || !otp.challenge) {
      return { ok: false as const, error: otp.error ?? "Could not send a new verification code." };
    }
    return { ok: true as const, challenge: otp.challenge, maskedEmail: otp.maskedEmail };
  });

export const syncAgentProfile = createServerFn({ method: "POST" })
  .validator((d: { email: string; userId: string }) =>
    z.object({ email: z.string().email(), userId: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const email = data.email.trim().toLowerCase();
      // The caller must be signed in as exactly this user with exactly this email;
      // otherwise anyone could re-link someone else's agency profile.
      const { getAgentCaller } = await import("./panel-gate");
      const caller = await getAgentCaller();
      if (!caller || caller.userId !== data.userId || caller.email !== email) {
        return { ok: false as const, agent: null };
      }
      if (!caller.approved) return { ok: false as const, agent: null };
      const { data: agent } = await supabaseAdmin
        .from("agents")
        .select("user_id, agency_name, email, status, mfa_enabled")
        .eq("user_id", data.userId)
        .maybeSingle();
      if (!agent || agent.email.trim().toLowerCase() !== email) {
        return { ok: false as const, agent: null };
      }

      return { ok: true as const, agent };
    } catch {
      return { ok: false as const, agent: null };
    }
  });


/**
 * Server-verified read of the signed-in agent's OWN profile.
 * Used by the portal when the browser (RLS-scoped) read returns no row, so a
 * database policy drift cannot lock out an approved, correctly bound agent.
 * Identity comes only from the verified JWT + OTP session + confirmed email
 * bound to this exact auth user id (see getAgentCaller); no email lookup, no
 * cross-account access, no RLS change.
 */
export const getMyAgentProfile = createServerFn({ method: "POST" }).handler(async () => {
  try {
    const { getAgentCaller } = await import("./panel-gate");
    const caller = await getAgentCaller();
    if (!caller) return { ok: false as const, reason: "verify" as const, agent: null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: agent, error } = await supabaseAdmin
      .from("agents")
      .select("user_id, agency_name, contact_person, email, city, cell_number, country_code, status")
      .eq("user_id", caller.userId)
      .maybeSingle();
    if (error) return { ok: false as const, reason: "error" as const, agent: null };
    if (!agent) return { ok: false as const, reason: "missing" as const, agent: null };
    return { ok: true as const, reason: null, agent };
  } catch {
    return { ok: false as const, reason: "error" as const, agent: null };
  }
});

export const revokeAgentMfaSession = createServerFn({ method: "POST" }).handler(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const token = getRequest()?.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();
  if (!token) return { ok: false as const };
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) return { ok: false as const };
    const { readAgentJwtClaims, revokeAgentMfaSession: revokeSessionGrant } = await import("./agent-mfa.server");
    const claims = readAgentJwtClaims(token);
    if (claims.sub !== data.user.id) return { ok: false as const };
    await revokeSessionGrant(data.user.id, claims.session_id!);
    return { ok: true as const };
  } catch {
    return { ok: false as const };
  }
});


// Agent-controlled preference for email verification at sign-in.
// The caller is authenticated by the Supabase bearer token; service-role writes
// keep the protected mfa_enabled column out of direct browser updates.
export const setAgentLoginMfa = createServerFn({ method: "POST" })
  .validator((d: { enabled: boolean }) =>
    z.object({ enabled: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const token = getRequest()?.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();
    if (!token) return { ok: false as const, error: "Please sign in again." };

    const { getAgentCaller } = await import("./panel-gate");
    const caller = await getAgentCaller();
    if (!caller?.approved) return { ok: false as const, error: "Approved, verified agent access is required." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !authData.user || authData.user.id !== caller.userId) {
      return { ok: false as const, error: "Please sign in again." };
    }

    const { data: agent, error: agentError } = await supabaseAdmin
      .from("agents")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (agentError || !agent) {
      return { ok: false as const, error: "Agent profile not found." };
    }

    const { error } = await supabaseAdmin
      .from("agents")
      .update({ mfa_enabled: data.enabled })
      .eq("user_id", authData.user.id);
    if (error) return { ok: false as const, error: "Could not update login verification preference." };
    return { ok: true as const, enabled: data.enabled };
  });
