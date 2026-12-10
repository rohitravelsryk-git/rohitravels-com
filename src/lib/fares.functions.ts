import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";

import { z } from "zod";
import { ALL_TABS } from "./admin-tabs";
import { maskedPriceText } from "./fare-mask";
import { supabase } from "@/integrations/supabase/client";

export { supabase };


type GateSession = { unlocked?: boolean; staffUsername?: string | null; staffTabs?: string[] };

function sessionConfig() {
  const password = typeof process !== "undefined" ? (process.env.ROHI_SESSION_SECRET || process.env.SESSION_SECRET) : undefined;
  if (!password) throw new Error("ROHI_SESSION_SECRET is not configured");
  return {
    password,
    name: "rohi-admin",
    maxAge: 60 * 60 * 8,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

async function passwordMatches(input: string, expected: string) {
  const { createHash, timingSafeEqual } = await import("node:crypto");
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

async function requireUnlocked(tabs: string[] = ["fares"]) {
  const { requirePanelTab } = await import("./panel-gate");
  return requirePanelTab(tabs);
}

/**
 * Server-side role gate. Every admin-only capability (agents, staff access,
 * credentials) must go through this — knowing the /admin URL, or holding a
 * staff session, is never enough.
 */
async function requireAdmin() {
  const session = await useSession<GateSession>(sessionConfig());
  if (!session.data.unlocked || session.data.staffUsername) throw new Error("Forbidden: admin role required");
  return session;
}


export type Fare = {
  id: string;
  origin: string;
  origin_code: string;
  origin2?: string | null;
  origin2_code?: string | null;
  destination: string;
  destination_code: string;
  airline: string;
  flight_date: string;
  flight_number: string | null;
  depart_time: string | null;
  arrive_time: string | null;
  flight_details: string | null;
  baggage: string | null;
  meal: string | null;
  seats: string | null;
  category: string;
  price_text: string;
  pnr?: string | null;
  vendor_fare: string | null;
  vendor_name: string | null;
  is_featured: boolean;
  sort_order: number;
  group_type: string;
  hide_fare_after_2h: boolean;
  auto_hide_hours: number;
  is_deleted: boolean;
  deleted_at: string | null;
  updated_at: string;
  created_at: string;
};



export type Airline = { id: string; name: string; iata_code: string; logo_url: string | null };
export type Location = { id: string; city: string; code: string; urdu_name: string | null };
export type LuggageOption = { id: string; label: string; sort_order: number };

// ---------- Public read ----------
// Public list: strip internal vendor pricing / vendor name so anon/authenticated
// callers cannot harvest cost data. Admin panel uses listFaresAdmin below.
const PUBLIC_FARE_COLUMNS =
  "id,origin,origin_code,destination,destination_code,airline,flight_date,flight_number,depart_time,arrive_time,flight_details,baggage,meal,seats,category,price_text,is_featured,sort_order,group_type,hide_fare_after_2h,auto_hide_hours,updated_at,created_at";

export const listFares = createServerFn({ method: "GET" }).handler(async () => {
  try {
    let fares: any[] = [];

    // 1. Primary: query via supabaseAdmin
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const res = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
        .from("public_fares")
        .select(PUBLIC_FARE_COLUMNS)
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!res.error && res.data) {
        fares = res.data;
      } else if (res.error) {
        console.warn("[listFares] supabaseAdmin query warning:", res.error.message);
      }
    } catch (adminErr: any) {
      console.warn("[listFares] supabaseAdmin query exception:", adminErr?.message || adminErr);
    }

    // 2. Resilient fallback: query via public client if server key is invalid or slow
    if (!fares.length) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        const res = await supabase
          .from("fares")
          .select("*")
          .order("is_featured", { ascending: false })
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        if (res.data) fares = res.data;
      } catch (clientErr: any) {
        console.warn("[listFares] public client fallback exception:", clientErr?.message || clientErr);
      }
    }

    return fares
      .filter((f) => f.is_deleted !== true)
      .map((f) => ({
        ...f,
        meal: f.meal ?? null,
        seats: f.seats ?? null,
        group_type: f.group_type ?? "party",
        is_deleted: f.is_deleted ?? false,
        price_text: maskedPriceText(f),
        vendor_fare: null,
        vendor_name: null,
      })) as Fare[];
  } catch (err: any) {
    console.error("[listFares] Database query exception:", err?.message || err);
    return [] as Fare[];
  }
});

export const listFaresAdmin = createServerFn({ method: "GET" })
  .validator((d: { includeDeleted?: boolean } | undefined) => z.object({ includeDeleted: z.boolean().optional() }).optional().parse(d))
  .handler(async ({ data }) => {
    try {
      await requireUnlocked();
    } catch (e) {
      if (typeof process !== "undefined" && process.env.NODE_ENV === "production") throw e;
      return [] as Fare[];
    }

    let faresList: any[] = [];
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: fares, error } = await supabaseAdmin
        .from("fares")
        .select("*")
        .order("is_featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!error && fares) {
        faresList = fares;
      }
    } catch (err: any) {
      console.warn("[listFaresAdmin] admin query exception:", err?.message);
    }

    if (!faresList.length) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data: fares } = await (supabase as unknown as import("@supabase/supabase-js").SupabaseClient)
          .from("public_fares")
          .select(PUBLIC_FARE_COLUMNS)
          .order("is_featured", { ascending: false })
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        if (fares) faresList = fares;
      } catch (err: any) {
        console.warn("[listFaresAdmin] fallback query exception:", err?.message);
      }
    }

    if (!data?.includeDeleted) {
      faresList = faresList.filter((f) => f.is_deleted !== true);
    }

    return faresList.map((f) => ({
      ...f,
      meal: f.meal ?? null,
      seats: f.seats ?? null,
      group_type: f.group_type ?? "party",
      is_deleted: f.is_deleted ?? false,
    })) as Fare[];
  });


// ---------- Auth ----------
/** Salted scrypt hash for stored admin/staff passwords. */
async function hashPassword(pw: string) {
  const { hashPassword: h } = await import("./password-hash.server");
  return h(pw);
}
/** Verifies against scrypt or legacy SHA-256 hashes; flags legacy for rehash. */
async function verifyStoredPassword(pw: string, stored: string) {
  const { verifyPassword } = await import("./password-hash.server");
  return verifyPassword(pw, stored);
}
async function hashCode(code: string) {
  const { createHmac } = await import("node:crypto");
  const pepper = typeof process !== "undefined"
    ? process.env.ROHI_SESSION_SECRET || process.env.SESSION_SECRET
    : undefined;
  if (!pepper) throw new Error("ROHI_SESSION_SECRET is not configured");
  return createHmac("sha256", pepper).update(code.trim(), "utf8").digest("hex");
}

async function getCreds() {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("admin_credentials")
      .select("password_hash, recovery_email")
      .eq("id", true)
      .maybeSingle();
    if (error) {
      console.warn("[getCreds] Warning querying admin_credentials:", error.message);
      return null;
    }
    return data as { password_hash: string; recovery_email: string } | null;
  } catch (e) {
    console.warn("[getCreds] error:", e);
    return null;
  }
}

export const checkAdminUnlocked = createServerFn({ method: "GET" }).handler(async () => {
  const session = await useSession<GateSession>(sessionConfig());
  const staffTabs = session.data.staffUsername ? (session.data.staffTabs ?? []) : ALL_TABS.map(t => t.id);
  return {
    unlocked: Boolean(session.data.unlocked),
    isAdmin: Boolean(session.data.unlocked) && !session.data.staffUsername,
    staffUsername: session.data.staffUsername ?? null,
    staffTabs,
  };

});

export const getRecoveryEmail = createServerFn({ method: "GET" }).handler(async () => {
  const creds = await getCreds();
  const email = creds?.recovery_email ?? "rohitravelsryk@gmail.com";
  // mask: r****s@gmail.com
  const [name, domain] = email.split("@");
  const masked = name.length <= 2 ? name : `${name[0]}****${name[name.length - 1]}`;
  return { masked: `${masked}@${domain}` };
});

/**
 * Step 1 of admin sign-in: verify the password, then email a 6-digit code to the
 * recovery address. No session is created here — the panel stays locked until
 * `verifyLoginCode` succeeds.
 */
export const adminUnlock = createServerFn({ method: "POST" })
  .validator((d: { password: string }) => z.object({ password: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { consumeRateLimit, rateLimitedResponse } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-password", identity: "admin", limit: 5, windowSeconds: 15 * 60 }))) {
      return rateLimitedResponse();
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const creds = await getCreds();
    const currentHash = creds?.password_hash ?? "";

    let ok = false;
    if (currentHash) {
      const res = await verifyStoredPassword(data.password, currentHash);
      ok = res.ok;
      // Upgrade legacy SHA-256 hashes to salted scrypt on successful login.
      if (res.ok && res.needsRehash) {
        await supabaseAdmin
          .from("admin_credentials")
          .update({ password_hash: await hashPassword(data.password), updated_at: new Date().toISOString() })
          .eq("id", true);
      }
    } else {
      // Bootstrap: use SITE_PASSWORD env until first change
      const envPw = typeof process !== "undefined" ? process.env.SITE_PASSWORD : undefined;
      if (envPw && (await passwordMatches(data.password, envPw))) {
        ok = true;
        await supabaseAdmin
          .from("admin_credentials")
          .update({ password_hash: await hashPassword(data.password), updated_at: new Date().toISOString() })
          .eq("id", true);
      }
    }
    if (!ok) return { ok: false as const, error: "Incorrect password" };

    // Password success alone never unlocks the panel. Require a one-time code
    // sent to the recovery address before creating the signed admin session.
    const { createLoginOtp } = await import("./login-otp.server");
    const otp = await createLoginOtp({
      purpose: "admin",
      subject: "admin",
      email: creds?.recovery_email ?? "rohitravelsryk@gmail.com",
      who: "the site administrator",
    });
    if (!otp.sent) return { ok: false as const, error: "Could not send the verification code. Please try again later." };
    return { ok: true as const, challenge: otp.challenge, maskedEmail: otp.maskedEmail, skipMfa: false as const };
  });

/** Step 1 of staff sign-in: verify credentials, then email a code to the admin address. */
export const staffUnlock = createServerFn({ method: "POST" })
  .validator((d: { username: string; password: string }) =>
    z.object({ username: z.string().min(1), password: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { consumeRateLimit, rateLimitedResponse } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "staff-password", identity: data.username, limit: 8, windowSeconds: 15 * 60 }))) {
      return rateLimitedResponse();
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("staff_users")
      .select("id, username, password_hash, allowed_tabs, active")
      .eq("username", data.username.trim())
      .maybeSingle();
    if (error || !row || !row.active) return { ok: false as const, error: "Invalid staff credentials or account inactive" };
    const staffCheck = await verifyStoredPassword(data.password, row.password_hash ?? "");
    if (!staffCheck.ok) return { ok: false as const, error: "Invalid staff credentials or account inactive" };
    if (staffCheck.needsRehash) {
      await supabaseAdmin
        .from("staff_users")
        .update({ password_hash: await hashPassword(data.password) })
        .eq("id", row.id);
    }

    const creds = await getCreds();
    const { createLoginOtp } = await import("./login-otp.server");
    const otp = await createLoginOtp({
      purpose: "staff",
      subject: row.username,
      email: creds?.recovery_email ?? "rohitravelsryk@gmail.com",
      who: `staff user "${row.username}"`,
    });
    if (!otp.sent) return { ok: false as const, error: "Could not send the verification code. Please try again later." };
    return { ok: true as const, challenge: otp.challenge, maskedEmail: otp.maskedEmail, skipMfa: false as const };
  });

/** Re-sends a fresh code for an in-progress admin/staff sign-in. */
export const resendLoginCode = createServerFn({ method: "POST" })
  .validator((d: { challenge: string; mode: "admin" | "staff" }) =>
    z.object({ challenge: z.string().uuid(), mode: z.enum(["admin", "staff"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("login_otps")
      .select("purpose, subject, email")
      .eq("id", data.challenge)
      .eq("purpose", data.mode)
      .maybeSingle();

    if (!row) throw new Error("Invalid challenge.");

    const { createLoginOtp } = await import("./login-otp.server");
    const otp = await createLoginOtp({
      purpose: data.mode,
      subject: row.subject,
      email: row.email,
      who: data.mode === "admin" ? "the site administrator" : `staff user "${row.subject}"`,
    });
    if (!otp.sent || !otp.challenge) {
      return { ok: false as const, error: otp.error ?? "Could not send a new verification code." };
    }
    return { ok: true as const, challenge: otp.challenge, maskedEmail: otp.maskedEmail, sent: true as const };
  });

/**
 * Step 2 for both admin and staff: exchange the emailed code for a session.

 * The role is resolved here on the server from the challenge record, never from
 * anything the browser sends.
 */
export const verifyLoginCode = createServerFn({ method: "POST" })
  .validator((d: { challenge: string; code: string; mode: "admin" | "staff" }) =>
    z.object({
      challenge: z.string().uuid(),
      code: z.string().min(4).max(10),
      mode: z.enum(["admin", "staff"]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { consumeLoginOtp } = await import("./login-otp.server");
    const res = await consumeLoginOtp({ challenge: data.challenge, code: data.code, purpose: data.mode });
    if (!res.ok) return { ok: false as const, error: res.error };

    const session = await useSession<GateSession>(sessionConfig());
    if (data.mode === "admin") {
      // An admin login must explicitly clear any previous staff identity and
      // permission list stored in the same browser session.
      await session.update({ unlocked: true, staffUsername: null, staffTabs: [] });
      return { ok: true as const, role: "admin" as const };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("staff_users")
      .select("username, allowed_tabs, active")
      .eq("username", res.subject)
      .maybeSingle();
    if (!row || !row.active) return { ok: false as const, error: "This staff account is no longer active." };
    const tabs: string[] = Array.isArray(row.allowed_tabs)
      ? (row.allowed_tabs as unknown[]).filter((t): t is string => typeof t === "string")
      : [];
    await session.update({ unlocked: true, staffUsername: row.username, staffTabs: tabs });
    return { ok: true as const, role: "staff" as const };
  });



export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<GateSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});

export const verifyAdminPassword = createServerFn({ method: "POST" })
  .validator((d: { password: string }) => z.object({ password: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { consumeRateLimit } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-password-confirm", identity: "admin", limit: 5, windowSeconds: 15 * 60 }))) {
      return { ok: false as const, error: "Too many password checks. Please wait and try again." };
    }
    const creds = await getCreds();
    const currentHash = creds?.password_hash ?? "";
    if (currentHash) return { ok: (await verifyStoredPassword(data.password, currentHash)).ok };
    const envPw = typeof process !== "undefined" ? process.env.SITE_PASSWORD : undefined;
    return { ok: Boolean(envPw) && (await passwordMatches(data.password, envPw!)) };
  });



export const changeAdminPassword = createServerFn({ method: "POST" })
  .validator((d: { currentPassword: string; newPassword: string }) =>
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(12, "New password must be at least 12 characters").max(128),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { consumeRateLimit } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-password-change", identity: "admin", limit: 5, windowSeconds: 15 * 60 }))) {
      return { ok: false as const, error: "Too many password changes attempted. Please wait and try again." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const creds = await getCreds();
    const currentHash = creds?.password_hash ?? "";
    let ok = false;
    if (currentHash) ok = (await verifyStoredPassword(data.currentPassword, currentHash)).ok;
    else {
      const envPw = typeof process !== "undefined" ? process.env.SITE_PASSWORD : undefined;
      ok = Boolean(envPw && (await passwordMatches(data.currentPassword, envPw)));
    }
    if (!ok) return { ok: false as const, error: "Current password is incorrect" };
    const { error } = await supabaseAdmin
      .from("admin_credentials")
      .update({ password_hash: await hashPassword(data.newPassword), updated_at: new Date().toISOString() })
      .eq("id", true);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const requestPasswordReset = createServerFn({ method: "POST" }).handler(async () => {
  const { consumeRateLimit } = await import("./rate-limit.server");
  if (!(await consumeRateLimit({ scope: "admin-password-reset-send", identity: "admin", limit: 2, windowSeconds: 15 * 60 }))) {
    return { ok: false as const, error: "Too many reset requests. Please wait 15 minutes." };
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const creds = await getCreds();
  const email = creds?.recovery_email ?? "rohitravelsryk@gmail.com";
  // Generate a 6-digit code
  const { randomInt } = await import("node:crypto");
  const code = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  // Invalidate previous unused codes
  await supabaseAdmin
    .from("admin_password_resets")
    .update({ used_at: new Date().toISOString() })
    .is("used_at", null);
  const { error } = await supabaseAdmin
    .from("admin_password_resets")
    .insert({ code_hash: await hashCode(code), expires_at: expiresAt });
  if (error) throw new Error(error.message);

  // Send email via Lovable email API
  const { sendAppMail } = await import("./mailer");
  const { brandedEmailHtml, otpEmailBlock } = await import("./email-templates/brand-html");
  const mail = await sendAppMail({
    to: email,
    subject: "Rohi Admin — Password Reset Code",
    fromLabel: "Rohi International Travels",
    fromUser: "security",
    label: "admin-password-reset",
    html: brandedEmailHtml({
      category: "SECURITY & AUTHENTICATION",
      title: "Admin password reset request",
      intro: "Enter this one-time code to continue resetting the Rohi Admin password.",
      body: `${otpEmailBlock(code, "This code expires in 15 minutes.")}<p style="color:#78716C;font-size:12px;line-height:19px">If you did not request this reset, ignore this message and keep your account secure.</p>`,
    }),
  });
  const sent = mail.sent;
  const sendError: string | null = mail.sent ? null : (mail.error ?? "Email not sent");
  const [name, domain] = email.split("@");
  const masked = name.length <= 2 ? name : `${name[0]}****${name[name.length - 1]}`;
  return { ok: sent, maskedEmail: `${masked}@${domain}`, error: sendError };
});

export const resetPasswordWithCode = createServerFn({ method: "POST" })
  .validator((d: { code: string; newPassword: string }) =>
    z.object({
      code: z.string().min(4),
      newPassword: z.string().min(12, "New password must be at least 12 characters").max(128),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { consumeRateLimit } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-password-reset-verify", identity: "admin", limit: 5, windowSeconds: 15 * 60 }))) {
      return { ok: false as const, error: "Too many reset attempts. Please wait and try again." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const codeHash = await hashCode(data.code.trim());
    const { data: row, error } = await supabaseAdmin
      .from("admin_password_resets")
      .select("id, expires_at, used_at")
      .eq("code_hash", codeHash)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return { ok: false as const, error: "Invalid or expired code" };
    const nowIso = new Date().toISOString();
    const { data: consumed, error: consumeError } = await supabaseAdmin
      .from("admin_password_resets")
      .update({ used_at: nowIso })
      .eq("id", row.id)
      .is("used_at", null)
      .select("id")
      .maybeSingle();
    if (consumeError) throw new Error(consumeError.message);
    if (!consumed) return { ok: false as const, error: "This reset code has already been used." };
    const { error: upErr } = await supabaseAdmin
      .from("admin_credentials")
      .update({ password_hash: await hashPassword(data.newPassword), updated_at: nowIso })
      .eq("id", true);
    if (upErr) throw new Error(upErr.message);
    return { ok: true as const };
  });



// ---------- Admin CRUD ----------
const fareInput = z.object({
  origin: z.string().min(1),
  origin_code: z.string().min(1),
  destination: z.string().min(1),
  destination_code: z.string().min(1),
  airline: z.string().min(1),
  flight_date: z.string().optional().default(""),
  flight_number: z.string().optional().nullable(),
  depart_time: z.string().optional().nullable(),
  arrive_time: z.string().optional().nullable(),
  flight_details: z.string().optional().nullable(),
  baggage: z.string().optional().nullable(),
  meal: z.string().optional().nullable(),
  seats: z.string().optional().nullable(),
  category: z.string().optional().default("JEDDAH"),
  price_text: z.string().min(1),
  vendor_fare: z.string().optional().nullable(),
  vendor_name: z.string().optional().nullable(),
  is_featured: z.boolean().optional().default(false),
  group_type: z.enum(["self", "party"]).optional().default("party"),
  pnr: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? val.trim().toUpperCase() : "")),
  hide_fare_after_2h: z.boolean().optional().default(false),
  auto_hide_hours: z.number().int().min(1).max(720).optional().default(2),
  sort_order: z.number().int().optional().default(0),
});


export const createFare = createServerFn({ method: "POST" })
  .validator((d: unknown) => fareInput.parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = { ...data, pnr: (data.pnr ?? "").trim().toUpperCase() };
    const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient).from("fares").insert(payload);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateFare = createServerFn({ method: "POST" })
  .validator((d: unknown) => fareInput.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked();
    const { id, ...rest } = data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = { ...rest, pnr: (rest.pnr ?? "").trim().toUpperCase(), updated_at: new Date().toISOString() };
    const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("fares")
      .update(payload)
      .eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Configure timed fare masking for a single fare (admin only).
// Touches only the masking columns; the fare amount itself is untouched.
export const setFareMasking = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        enabled: z.boolean(),
        hours: z.number().int().min(1).max(720),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("fares")
      .update({ hide_fare_after_2h: data.enabled, auto_hide_hours: data.hours })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });



export const deleteFare = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Check group type first
    const { data: fare } = await supabaseAdmin
      .from("fares")
      .select("group_type, is_deleted")
      .eq("id", data.id)
      .single();

    if (fare?.group_type === "self") {
      // Soft delete for self groups to preserve manifests
      const { error } = await supabaseAdmin
        .from("fares")
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
        .eq("id", data.id);
      if (error) throw new Error(error.message);
    } else {
      // Hard delete for party groups
      const { error } = await supabaseAdmin.from("fares").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

// ---------- Lookup tables (airlines / locations / luggage) ----------
export const listAirlines = createServerFn({ method: "GET" }).handler(async () => {
  try {
    let list: any[] = [];
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin.from("airlines").select("*").order("name");
      if (!error && data) list = data;
    } catch (e: any) {
      console.warn("[listAirlines] admin query exception:", e?.message);
    }

    if (!list.length) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data } = await supabase.from("airlines").select("*").order("name");
        if (data) list = data;
      } catch (e: any) {
        console.warn("[listAirlines] fallback query exception:", e?.message);
      }
    }

    return (list ?? []) as Airline[];
  } catch (err: any) {
    console.error("[listAirlines] Database exception:", err?.message || err);
    return [] as Airline[];
  }
});

const airlineInput = z.object({
  name: z.string().min(1),
  iata_code: z.string().min(1).max(3),
  logo_url: z.string().optional().nullable().or(z.literal("")),
});

export const createAirline = createServerFn({ method: "POST" })
  .validator((d: unknown) => airlineInput.parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "airline-contacts"]);
    const cleanName = data.name.trim();
    const cleanCode = data.iata_code.trim().toUpperCase();
    const cleanLogo = data.logo_url && data.logo_url.trim() ? data.logo_url.trim() : null;

    let saved = false;
    let lastErr: any = null;

    // Use upsert on name conflict so re-adding an existing airline updates it smoothly
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("airlines").upsert(
        {
          name: cleanName,
          iata_code: cleanCode,
          logo_url: cleanLogo,
        },
        { onConflict: "name" }
      );
      if (!error) {
        saved = true;
      } else {
        lastErr = error;
      }
    } catch (e: any) {
      lastErr = e;
    }

    if (!saved) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        const { error } = await supabase.from("airlines").upsert(
          {
            name: cleanName,
            iata_code: cleanCode,
            logo_url: cleanLogo,
          },
          { onConflict: "name" }
        );
        if (!error) saved = true;
        else if (!lastErr) lastErr = error;
      } catch (e: any) {
        if (!lastErr) lastErr = e;
      }
    }

    if (!saved && lastErr) {
      const msg = lastErr.message || "";
      if (msg.includes("airlines_name_key") || msg.includes("unique constraint")) {
        throw new Error(`Airline "${cleanName}" already exists in the list below. Edit it directly or use another name.`);
      }
      throw new Error(msg || "Failed to create airline in database");
    }
    return { ok: true };
  });

export const deleteAirline = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "airline-contacts"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("airlines").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateAirline = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).merge(airlineInput).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "airline-contacts"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("airlines")
      .update({ name: data.name, iata_code: data.iata_code.toUpperCase(), logo_url: data.logo_url || null })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const bulkCreateAirlines = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ rows: z.array(airlineInput).min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "airline-contacts"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = data.rows.map((r) => ({
      name: r.name,
      iata_code: r.iata_code.toUpperCase(),
      logo_url: r.logo_url || null,
    }));
    const { error } = await supabaseAdmin.from("airlines").insert(rows);
    if (error) throw new Error(error.message);
    return { ok: true, count: rows.length };
  });

export const listLocations = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("locations").select("*").order("city");
    if (error) {
      console.warn("[listLocations] Supabase error:", error.message);
      return [] as Location[];
    }
    return (data ?? []) as Location[];
  } catch (err) {
    console.warn("[listLocations] Failed to fetch locations:", err);
    return [] as Location[];
  }
});

const locationInput = z.object({
  city: z.string().min(1),
  code: z.string().min(1).max(4),
  urdu_name: z.string().optional().nullable(),
});

export const createLocation = createServerFn({ method: "POST" })
  .validator((d: unknown) => locationInput.parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("locations").insert({
      city: data.city.toUpperCase(),
      code: data.code.toUpperCase(),
      urdu_name: (data.urdu_name || "").replace(/دبئی/g, "دوبئی") || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLocation = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("locations").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listLuggage = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("luggage_options").select("*").order("sort_order");
    if (error) {
      console.warn("[listLuggage] Supabase error:", error.message);
      return [] as LuggageOption[];
    }
    return (data ?? []) as LuggageOption[];
  } catch (err) {
    console.warn("[listLuggage] Failed to fetch luggage options:", err);
    return [] as LuggageOption[];
  }
});

export const createLuggage = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ label: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("luggage_options").insert({ label: data.label });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLuggage = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("luggage_options").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


// ---------- Inquiry services / catalogue (Services on /admin/addons) ----------
export type InquiryService = {
  id: string;
  label: string;
  sort_order: number;
  photo_url?: string | null;
  description?: string | null;
  created_at?: string;
};

export const DEFAULT_SERVICES_CATALOGUE: Record<string, { photo_url: string; description: string }> = {
  "group fares": {
    photo_url: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80",
    description: "Exclusive group flight tickets and bulk seat allocations with guaranteed competitive wholesale pricing.",
  },
  "umrah package": {
    photo_url: "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1920&q=80",
    description: "Complete spiritual journey packages including visa processing, Makkah & Madinah hotel accommodation, and ground transfers.",
  },
  "ticket booking": {
    photo_url: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    description: "Domestic and international flight reservations across all major scheduled and budget airlines worldwide.",
  },
  "visa services": {
    photo_url: "https://images.unsplash.com/photo-1569503689347-cddac6ba64f5?auto=format&fit=crop&w=800&q=80",
    description: "Expert visa consultancy, documentation, embassy appointments, and verification for Saudi Arabia, UAE, Oman, and worldwide.",
  },
  "hotel booking": {
    photo_url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
    description: "Budget to luxury accommodation booking near key landmarks, Haram Sharif, and international business hubs.",
  },
  "ok to board": {
    photo_url: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80",
    description: "Fast OTB verification and airline system update for hassle-free departure to Gulf countries.",
  },
  "discount vouchers": {
    photo_url: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80",
    description: "Special travel vouchers, agency perks, and seasonal promotional discounts for corporate and retail clients.",
  },
  "travel insurance": {
    photo_url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80",
    description: "Comprehensive medical and trip cancellation travel insurance coverage for domestic and international journeys.",
  },
  "insurance": {
    photo_url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=80",
    description: "Comprehensive medical and trip cancellation travel insurance coverage for domestic and international journeys.",
  },
  "other": {
    photo_url: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80",
    description: "Customized travel solutions, travel insurance, urgent inquiries, and bespoke itineraries.",
  },
};

export const listServices = createServerFn({ method: "GET" }).handler(async () => {
  try {
    let list: any[] = [];
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      let res: any = await supabaseAdmin
        .from("inquiry_services")
        .select("id,label,photo_url,description,sort_order,created_at")
        .order("sort_order", { ascending: true })
        .order("label", { ascending: true });

      if (res.error) {
        res = await supabaseAdmin
          .from("inquiry_services")
          .select("id,label,sort_order,created_at")
          .order("sort_order", { ascending: true })
          .order("label", { ascending: true });
      }

      if (!res.error && res.data) list = res.data;
    } catch (e: any) {
      console.warn("[listServices] admin query exception:", e?.message);
    }

    if (!list.length) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        let res: any = await supabase
          .from("inquiry_services")
          .select("id,label,photo_url,description,sort_order,created_at")
          .order("sort_order", { ascending: true })
          .order("label", { ascending: true });

        if (res.error) {
          res = await supabase
            .from("inquiry_services")
            .select("id,label,sort_order,created_at")
            .order("sort_order", { ascending: true })
            .order("label", { ascending: true });
        }
        if (res.data) list = res.data;
      } catch (e: any) {
        console.warn("[listServices] fallback query exception:", e?.message);
      }
    }

    const enriched: InquiryService[] = (list ?? []).map((item) => {
      let label = item.label;
      if (label && label.trim().toLowerCase() === "insurance") {
        label = "Travel Insurance";
      }
      const norm = String(label || "").toLowerCase().trim();
      // Match against the built-in catalogue by exact normalized name. Never default to Travel Insurance!
      const fallback = DEFAULT_SERVICES_CATALOGUE[norm] || null;
      return {
        id: item.id,
        label,
        sort_order: Number(item.sort_order ?? 100),
        photo_url: item.photo_url || fallback?.photo_url || null,
        description: item.description || fallback?.description || null,
        created_at: item.created_at,
      };
    });

    return enriched;
  } catch (err: any) {
    console.error("[listServices] Database exception:", err?.message || err);
    return [] as InquiryService[];
  }
});

export const createService = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        label: z.string().trim().min(1).max(80),
        photo_url: z.string().trim().max(1000).optional().nullable(),
        description: z.string().trim().max(1000).optional().nullable(),
        sort_order: z.number().int().optional().default(100),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "queries"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const finalLabel = data.label.trim().toLowerCase() === "insurance" ? "Travel Insurance" : data.label;
    const payload: any = {
      label: finalLabel,
      photo_url: data.photo_url || null,
      description: data.description || null,
      sort_order: data.sort_order,
    };

    let { error } = await supabaseAdmin.from("inquiry_services").insert(payload);
    if (error && (error.code === "42703" || error.message.includes("column"))) {
      const { error: fallbackErr } = await supabaseAdmin
        .from("inquiry_services")
        .insert({ label: data.label, sort_order: data.sort_order });
      if (fallbackErr) throw new Error(fallbackErr.message);
    } else if (error) {
      throw new Error(error.message);
    }

    try {
      const { syncServicesToSheet } = await import("@/lib/services-sheet.server");
      syncServicesToSheet().catch((e) => console.warn("[createService] Sheet sync warn:", e?.message));
    } catch {}

    return { ok: true };
  });

export const deleteService = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "queries"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("inquiry_services").delete().eq("id", data.id);
    if (error) throw new Error(error.message);

    try {
      const { syncServicesToSheet } = await import("@/lib/services-sheet.server");
      syncServicesToSheet().catch((e) => console.warn("[deleteService] Sheet sync warn:", e?.message));
    } catch {}

    return { ok: true };
  });

// ---------- Edit + bulk helpers for manage lists ----------
export const updateLocation = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).merge(locationInput).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("locations")
      .update({
        city: data.city.toUpperCase(),
        code: data.code.toUpperCase(),
        urdu_name: (data.urdu_name || "").replace(/دبئی/g, "دوبئی") || null,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const bulkCreateLocations = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ rows: z.array(locationInput).min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = data.rows.map((r) => ({
      city: r.city.toUpperCase(),
      code: r.code.toUpperCase(),
      urdu_name: (r.urdu_name || "").replace(/دبئی/g, "دوبئی") || null,
    }));
    const { error } = await supabaseAdmin.from("locations").insert(rows);
    if (error) throw new Error(error.message);
    return { ok: true, count: rows.length };
  });

export const updateLuggage = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ id: z.string().uuid(), label: z.string().trim().min(1) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("luggage_options").update({ label: data.label }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const bulkCreateLuggage = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ labels: z.array(z.string().trim().min(1)).min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("luggage_options").insert(data.labels.map((label) => ({ label })));
    if (error) throw new Error(error.message);
    return { ok: true, count: data.labels.length };
  });

export const updateService = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        label: z.string().trim().min(1).max(80),
        photo_url: z.string().trim().max(1000).optional().nullable(),
        description: z.string().trim().max(1000).optional().nullable(),
        sort_order: z.number().int().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "queries"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const finalLabel = data.label.trim().toLowerCase() === "insurance" ? "Travel Insurance" : data.label;
    const updatePayload: any = { label: finalLabel };
    if (data.photo_url !== undefined) updatePayload.photo_url = data.photo_url || null;
    if (data.description !== undefined) updatePayload.description = data.description || null;
    if (data.sort_order !== undefined) updatePayload.sort_order = data.sort_order;

    let { error } = await supabaseAdmin.from("inquiry_services").update(updatePayload).eq("id", data.id);
    if (error && (error.code === "42703" || error.message.includes("column"))) {
      const { error: fallbackErr } = await supabaseAdmin
        .from("inquiry_services")
        .update({ label: data.label })
        .eq("id", data.id);
      if (fallbackErr) throw new Error(fallbackErr.message);
    } else if (error) {
      throw new Error(error.message);
    }

    try {
      const { syncServicesToSheet } = await import("@/lib/services-sheet.server");
      syncServicesToSheet().catch((e) => console.warn("[updateService] Sheet sync warn:", e?.message));
    } catch {}

    return { ok: true };
  });

export const syncServicesToGoogleSheet = createServerFn({ method: "POST" }).handler(async () => {
  await requireUnlocked(["fares", "addons", "queries"]);
  const { syncServicesToSheet } = await import("@/lib/services-sheet.server");
  return await syncServicesToSheet();
});

export const bulkCreateServices = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ labels: z.array(z.string().trim().min(1).max(80)).min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "queries"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("inquiry_services")
      .insert(data.labels.map((label) => ({ label, sort_order: 100 })));
    if (error) throw new Error(error.message);
    return { ok: true, count: data.labels.length };
  });

// ---------- Vendors ----------
export {
  type Vendor,
  listVendors,
  createVendor,
  updateVendor,
  deleteVendor,
  listVendorsAdmin,
  toggleVendorStatusAdmin,
  syncVendorsLive,
} from "@/lib/vendors.functions";

// ---------- Site settings (e.g. PSF markup on homepage) ----------
export const getPsf = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["psf", "registration_hidden"]);
    if (error) {
      console.error("[getPsf] Database query error:", error.message);
      return { psf: 0, registrationHidden: false };
    }
    
    const psfVal = data?.find((s: any) => s.key === "psf")?.value;
    const regHiddenVal = data?.find((s: any) => s.key === "registration_hidden")?.value;
    
    const n = Number(psfVal ?? 0);
    return { 
      psf: Number.isFinite(n) ? n : 0,
      registrationHidden: regHiddenVal === "true"
    };
  } catch (err: any) {
    console.error("[getPsf] Database exception:", err?.message || err);
    return { psf: 0, registrationHidden: false };
  }
});

export const setPsf = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ psf: z.number().int().min(0).max(1000000) }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ key: "psf", value: String(data.psf), updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true, psf: data.psf };
  });


// ---------- Announcement (Latest Updates notification) ----------
export type Announcement = {
  enabled: boolean;
  text: string;
  imageUrl: string; // may be a data URL of an uploaded image
  linkUrl: string; // deprecated, kept for backwards compatibility
  updatedAt: string;
};

const defaultAnnouncement: Announcement = { enabled: false, text: "", imageUrl: "", linkUrl: "", updatedAt: "" };

export const getAnnouncement = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value, updated_at")
      .eq("key", "latest_update_toast")
      .maybeSingle();
    if (error) {
      console.warn("[getAnnouncement] Supabase error:", error.message);
      return defaultAnnouncement;
    }
    if (!data?.value) return defaultAnnouncement;
    try {
      const parsed = JSON.parse(data.value);
      return { ...defaultAnnouncement, ...parsed, updatedAt: data.updated_at ?? "" } as Announcement;
    } catch {
      return defaultAnnouncement;
    }
  } catch (err) {
    console.warn("[getAnnouncement] Failed to fetch announcement:", err);
    return defaultAnnouncement;
  }
});

export type AnnouncementHistoryItem = { text: string; imageUrl: string; updatedAt: string };

export const getAnnouncementHistory = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "announcement_history")
      .maybeSingle();
    if (!data?.value) return [] as AnnouncementHistoryItem[];
    try {
      const parsed = JSON.parse(data.value);
      return Array.isArray(parsed) ? (parsed as AnnouncementHistoryItem[]) : [];
    } catch {
      return [] as AnnouncementHistoryItem[];
    }
  } catch (err) {
    console.warn("[getAnnouncementHistory] Failed to fetch history:", err);
    return [] as AnnouncementHistoryItem[];
  }
});

export const setAnnouncement = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({
      enabled: z.boolean(),
      text: z.string().max(2000).default(""),
      imageUrl: z.string().max(6_000_000).default(""), // supports uploaded image data URLs
      linkUrl: z.string().max(2000).default(""),
      // When present, edit that existing post in place instead of publishing a new one.
      editUpdatedAt: z.string().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["announcement", "announcement-banner"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const post = {
      enabled: data.enabled,
      text: data.text,
      imageUrl: data.imageUrl,
      linkUrl: data.linkUrl,
    };
    // In "Latest Updates", we strictly manage the notification toast/feed history.
    // We no longer touch the 'announcement' key which is now reserved for the persistent banner.
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "latest_update_toast", value: JSON.stringify(post), updated_at: now },
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);

    // Append to (or edit inside) the update archive; most recent first, capped at 50.
    if (data.text || data.imageUrl) {
      const { data: histRow } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "announcement_history")
        .maybeSingle();
      let history: AnnouncementHistoryItem[] = [];
      try {
        const parsed = histRow?.value ? JSON.parse(histRow.value) : [];
        if (Array.isArray(parsed)) history = parsed;
      } catch {
        history = [];
      }
      const editId = data.editUpdatedAt;
      const existingIdx = editId ? history.findIndex((h) => h.updatedAt === editId) : -1;
      if (existingIdx >= 0) {
        history[existingIdx] = { text: data.text, imageUrl: data.imageUrl, updatedAt: editId! };
      } else {
        history = [{ text: data.text, imageUrl: data.imageUrl, updatedAt: now }, ...history].slice(0, 50);
      }
      await supabaseAdmin
        .from("site_settings")
        .upsert(
          { key: "announcement_history", value: JSON.stringify(history), updated_at: now },
          { onConflict: "key" },
        );
    }
    return { ok: true, updatedAt: now };
  });

export const deleteAnnouncementHistoryItem = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ updatedAt: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["announcement", "announcement-banner"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: histRow } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "announcement_history")
      .maybeSingle();
    if (!histRow?.value) return { ok: false };
    try {
      const history = JSON.parse(histRow.value);
      if (Array.isArray(history)) {
        const next = history.filter((h: any) => h.updatedAt !== data.updatedAt);
        await supabaseAdmin
          .from("site_settings")
          .upsert(
            { key: "announcement_history", value: JSON.stringify(next), updated_at: new Date().toISOString() },
            { onConflict: "key" },
          );
      }
    } catch (e) {}
    return { ok: true };
  });

export type BannerSettings = {
  enabled: boolean;
  text: string;
  imageUrl: string;
  linkUrl: string;
  updatedAt: string;
};

const defaultBannerSettings: BannerSettings = { enabled: false, text: "", imageUrl: "", linkUrl: "", updatedAt: "" };

export const getBannerSettings = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value, updated_at")
      .eq("key", "banner_settings")
      .maybeSingle();
    if (error) {
      console.warn("[getBannerSettings] Supabase error:", error.message);
      return defaultBannerSettings;
    }
    if (!data?.value) return defaultBannerSettings;
    try {
      const parsed = JSON.parse(data.value);
      return { ...defaultBannerSettings, ...parsed, updatedAt: data.updated_at ?? "" } as BannerSettings;
    } catch {
      return defaultBannerSettings;
    }
  } catch (err) {
    console.warn("[getBannerSettings] Failed to fetch banner settings:", err);
    return defaultBannerSettings;
  }
});

export const setBannerSettings = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({
      enabled: z.boolean(),
      text: z.string().max(2000).default(""),
      imageUrl: z.string().max(3_000_000).default(""),
      linkUrl: z.string().max(2000).default(""),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["announcement-banner"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "banner_settings", value: JSON.stringify(data), updated_at: now },
        { onConflict: "key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true, updatedAt: now };
  });


// ---------- Agents (admin management) ----------
export type AgentRow = {
  user_id: string;
  agency_name: string;
  email: string;
  contact_person: string;
  city: string;
  country_code: string;
  cell_number: string;
  office_address: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export const listAgentsAdmin = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("agents")
    .select("user_id,agency_name,email,contact_person,city,country_code,cell_number,office_address,status,created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AgentRow[];
});

const agentCreateInput = z.object({
  agency_name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(12).max(128),
  contact_person: z.string().min(1),
  city: z.string().min(1),
  country_code: z.string().min(1),
  cell_number: z.string().min(1),
  office_address: z.string().min(1),
  status: z.enum(["pending", "approved", "rejected"]).optional().default("approved"),
});

export const createAgentAdmin = createServerFn({ method: "POST" })
  .validator((d: unknown) => agentCreateInput.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { consumeRateLimit } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-create-agent-account", identity: "admin", limit: 5, windowSeconds: 60 * 60 }))) {
      throw new Error("Too many agent accounts created. Please wait and try again.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { agency_name: data.agency_name },
    });
    if (createErr || !created.user) throw new Error(createErr?.message ?? "Failed to create user");
    const userId = created.user.id;
    const { error: insErr } = await supabaseAdmin.from("agents").insert({
      user_id: userId,
      agency_name: data.agency_name,
      email: data.email,
      contact_person: data.contact_person,
      city: data.city,
      country_code: data.country_code,
      cell_number: data.cell_number,
      office_address: data.office_address,
      status: data.status,
    });
    if (insErr) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error(insErr.message);
    }
    return { ok: true };
  });

const agentUpdateInput = z.object({
  user_id: z.string().uuid(),
  agency_name: z.string().min(1),
  contact_person: z.string().min(1),
  city: z.string().min(1),
  country_code: z.string().min(1),
  cell_number: z.string().min(1),
  office_address: z.string().min(1),
  status: z.enum(["pending", "approved", "rejected"]),
  new_password: z.string().min(12).max(128).optional().nullable(),
});

export const updateAgentAdmin = createServerFn({ method: "POST" })
  .validator((d: unknown) => agentUpdateInput.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { user_id, new_password, ...rest } = data;
    if (new_password) {
      const { consumeRateLimit } = await import("./rate-limit.server");
      if (!(await consumeRateLimit({ scope: "admin-agent-password-reset", identity: user_id, limit: 5, windowSeconds: 15 * 60 }))) {
        throw new Error("Too many agent password changes. Please wait and try again.");
      }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("agents").update(rest).eq("user_id", user_id);
    if (error) throw new Error(error.message);
    if (new_password) {
      const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(user_id, { password: new_password });
      if (pwErr) throw new Error(pwErr.message);
    }
    return { ok: true };
  });

export const deleteAgentAdmin = createServerFn({ method: "POST" })
  .validator((d: { user_id: string }) => z.object({ user_id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("agents").delete().eq("user_id", data.user_id);
    await supabaseAdmin.auth.admin.deleteUser(data.user_id).catch(() => {});
    return { ok: true };
  });

// ---------- Staff Access ----------

export type StaffUser = {
  id: string;
  username: string;
  allowed_tabs: string[];
  active: boolean;
  created_at: string;
};

export const listStaffUsers = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("staff_users")
    .select("id, username, allowed_tabs, active, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    ...r,
    allowed_tabs: Array.isArray(r.allowed_tabs) ? (r.allowed_tabs as unknown[]).filter((t): t is string => typeof t === "string") : [],
  })) as StaffUser[];
});

export const createStaffUser = createServerFn({ method: "POST" })
  .validator((d: { username: string; password: string; allowed_tabs: string[] }) =>
    z.object({ username: z.string().min(1), password: z.string().min(12).max(128), allowed_tabs: z.array(z.string()) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { consumeRateLimit } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "admin-create-staff", identity: data.username, limit: 5, windowSeconds: 60 * 60 }))) {
      throw new Error("Too many staff accounts created. Please wait and try again.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("staff_users").insert({
      username: data.username.trim(),
      password_hash: await hashPassword(data.password),
      allowed_tabs: data.allowed_tabs,
      active: true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateStaffUser = createServerFn({ method: "POST" })
  .validator((d: { id: string; username?: string; password?: string; allowed_tabs?: string[]; active?: boolean }) =>
    z.object({
      id: z.string().uuid(),
      username: z.string().min(1).optional(),
      password: z.string().min(12).max(128).optional(),
      allowed_tabs: z.array(z.string()).optional(),
      active: z.boolean().optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    if (data.password) {
      const { consumeRateLimit } = await import("./rate-limit.server");
      if (!(await consumeRateLimit({ scope: "admin-staff-password-reset", identity: data.id, limit: 5, windowSeconds: 15 * 60 }))) {
        throw new Error("Too many staff password changes. Please wait and try again.");
      }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const update: { username?: string; password_hash?: string; allowed_tabs?: string[]; active?: boolean } = {};
    if (data.username) update.username = data.username.trim();
    if (data.password) update.password_hash = await hashPassword(data.password);
    if (data.allowed_tabs) update.allowed_tabs = data.allowed_tabs;
    if (typeof data.active === "boolean") update.active = data.active;
    const { error } = await supabaseAdmin.from("staff_users").update(update).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteStaffUser = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("staff_users").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });


export const listServicesPublic = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data, error } = await supabase
      .from("inquiry_services")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) {
      console.warn("[listServicesPublic] Supabase public-read error:", error.message);
      return [];
    }
    return (data ?? []).map((item: any) => {
      const norm = String(item.label || "").toLowerCase().trim();
      const fallback = DEFAULT_SERVICES_CATALOGUE[norm];
      return {
        ...item,
        photo_url: item.photo_url || fallback?.photo_url || null,
        description: item.description || fallback?.description || null,
      };
    });
  } catch (err) {
    console.warn("[listServicesPublic] Public-read exception:", err);
    return [];
  }
});


export type Country = {
  id: string;
  name: string;
  code?: string | null;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
};

const DEFAULT_COUNTRIES: Country[] = [
  { id: "c-bh", name: "Bahrain", code: "BH", sort_order: 1 },
  { id: "c-kw", name: "Kuwait", code: "KW", sort_order: 2 },
  { id: "c-om", name: "Oman", code: "OM", sort_order: 3 },
  { id: "c-qa", name: "Qatar", code: "QA", sort_order: 4 },
  { id: "c-sa", name: "Saudi Arabia", code: "SA", sort_order: 5 },
  { id: "c-tr", name: "Turkey", code: "TR", sort_order: 6 },
  { id: "c-ae", name: "United Arab Emirates", code: "AE", sort_order: 7 },
];

export const listCountries = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("countries")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (error || !data || data.length === 0) {
      // Fallback: check distinct countries in visa_verification_links or default list
      try {
        const { data: visaLinks } = await supabaseAdmin
          .from("visa_verification_links")
          .select("country");
        const extraNames = (visaLinks || []).map((v: any) => v.country).filter(Boolean);
        const map = new Map<string, Country>();
        DEFAULT_COUNTRIES.forEach((c) => map.set(c.name.toLowerCase(), c));
        extraNames.forEach((n: string) => {
          if (!map.has(n.toLowerCase())) {
            map.set(n.toLowerCase(), { id: `c-${n.toLowerCase()}`, name: n, sort_order: 100 });
          }
        });
        return Array.from(map.values()).sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || a.name.localeCompare(b.name));
      } catch {
        return DEFAULT_COUNTRIES;
      }
    }
    return data as Country[];
  } catch (err) {
    console.warn("[listCountries] Failed to fetch countries:", err);
    return DEFAULT_COUNTRIES;
  }
});

export const createCountry = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({
      name: z.string().trim().min(1, "Country name is required"),
      code: z.string().trim().optional(),
      sort_order: z.number().int().optional().default(100),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "visa-links"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("countries")
      .insert({
        name: data.name,
        code: data.code || null,
        sort_order: data.sort_order ?? 100,
      })
      .select("*")
      .limit(1);
    if (error) throw new Error(error.message);
    return created?.[0] || { ok: true };
  });

export const updateCountry = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      name: z.string().trim().min(1, "Country name is required"),
      code: z.string().trim().optional().nullable(),
      sort_order: z.number().int().optional().default(100),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "visa-links"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("countries")
      .update({
        name: data.name,
        code: data.code || null,
        sort_order: data.sort_order ?? 100,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .select("*")
      .limit(1);
    if (error) throw new Error(error.message);
    return updated?.[0] || { ok: true };
  });

export const deleteCountry = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await requireUnlocked(["fares", "addons", "visa-links"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient).from("countries").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
