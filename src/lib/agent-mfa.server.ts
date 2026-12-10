type AgentJwtClaims = {
  sub: string;
  session_id: string;
  exp?: number;
};

export function readAgentJwtClaims(accessToken: string): AgentJwtClaims {
  const parts = accessToken.split(".");
  if (parts.length !== 3) throw new Error("Invalid authentication session");
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as Partial<AgentJwtClaims>;
  if (typeof payload.sub !== "string" || typeof payload.session_id !== "string") {
    throw new Error("Authentication session is missing required claims");
  }
  return { sub: payload.sub, session_id: payload.session_id, exp: payload.exp };
}

export async function registerAgentMfaSession(accessToken: string, expectedUserId: string) {
  const claims = readAgentJwtClaims(accessToken);
  if (claims.sub !== expectedUserId) throw new Error("Authentication session user mismatch");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient).from("agent_mfa_sessions").upsert(
    {
      session_id: claims.session_id,
      user_id: claims.sub,
      expires_at: expiresAt,
    },
    { onConflict: "session_id" },
  );
  if (error) throw new Error("Could not register verified login session");

  // Opportunistic cleanup of expired MFA session grants.
  await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
    .from("agent_mfa_sessions")
    .delete()
    .lt("expires_at", new Date().toISOString());

  return claims.session_id;
}

export async function assertAgentMfaSession(userId: string, sessionId: unknown) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: agent, error: agentError } = await supabaseAdmin
    .from("agents")
    .select("mfa_enabled")
    .eq("user_id", userId)
    .maybeSingle();
  if (agentError) {
    throw new Error("Agent profile could not be verified.");
  }
  // When an agency has explicitly disabled login email verification, a valid
  // Supabase password session is sufficient. Accounts without an agent row
  // (such as master admins) remain protected by OTP.
  if (agent?.mfa_enabled === false) return;

  if (typeof sessionId !== "string" || !sessionId) {
    throw new Error("Email verification is required. Please sign in again.");
  }
  const { data, error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
    .from("agent_mfa_sessions")
    .select("session_id")
    .eq("user_id", userId)
    .eq("session_id", sessionId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data) {
    throw new Error("Email verification is required. Please sign in again.");
  }
}

export async function revokeAgentMfaSession(userId: string, sessionId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
    .from("agent_mfa_sessions")
    .delete()
    .eq("user_id", userId)
    .eq("session_id", sessionId);
}
