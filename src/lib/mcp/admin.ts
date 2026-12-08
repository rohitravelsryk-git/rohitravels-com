import type { ToolContext } from "@lovable.dev/mcp-js";

export const ADMIN_EMAIL = "rohitravelsryk@gmail.com";

/**
 * The owner's email alone is not proof of identity (an address can be signed up
 * without mailbox proof), so the account must also hold the admin role that only
 * the database owner can grant.
 */
export async function isAdmin(ctx: ToolContext): Promise<boolean> {
  if (!ctx.isAuthenticated()) return false;
  const email = ctx.getUserEmail?.();
  const userId = ctx.getUserId?.();
  if (typeof email !== "string" || email.toLowerCase() !== ADMIN_EMAIL || !userId) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !error && !!data;
}

export function unauthorized(message = "Admin account required") {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}
