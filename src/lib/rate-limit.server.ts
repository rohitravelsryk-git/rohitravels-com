/**
 * Server-side persistent rate limiting.
 * Uses an atomic Supabase RPC so limits are shared across server instances.
 * Bucket identifiers are hashed before storage; raw IPs/emails are never persisted.
 */
import { createHmac } from "node:crypto";
import { getRequest } from "@tanstack/react-start/server";

export async function consumeRateLimit(opts: {
  scope: string;
  identity: string;
  limit: number;
  windowSeconds: number;
  includeIp?: boolean;
}): Promise<boolean> {
  const request = getRequest();
  const headers = request?.headers;
  // Prefer proxy-supplied client IP headers only. Never trust the first
  // x-forwarded-for entry, which can be supplied by the caller.
  const ip =
    headers?.get("cf-connecting-ip") ??
    headers?.get("x-real-ip") ??
    "unknown";
  const identity = opts.identity.trim().toLowerCase().slice(0, 320);
  const source = [opts.scope, identity, opts.includeIp === false ? "" : ip].join("|");
  const pepper = typeof process !== "undefined"
    ? process.env.ROHI_SESSION_SECRET || process.env.SESSION_SECRET
    : undefined;
  if (!pepper) {
    console.error("[security] rate limiter secret is not configured");
    return false;
  }
  const bucketKey = createHmac("sha256", pepper).update(`rohi-rate-limit-v1:${source}`).digest("hex");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;
  const { data, error } = await db.rpc("consume_security_rate_limit", {
    p_bucket_key: bucketKey,
    p_limit: opts.limit,
    p_window_seconds: opts.windowSeconds,
  });
  // Fail closed if the shared limiter is unavailable. Authentication and
  // account-creation endpoints must never silently become unthrottled.
  if (error) {
    console.error("[security] rate limiter unavailable:", error.message);
    return false;
  }
  return data === true;
}

export function rateLimitedResponse() {
  return { ok: false as const, error: "Too many attempts. Please wait a little and try again." };
}
