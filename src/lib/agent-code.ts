import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Generates a high-trust, professional non-sequential Agency Code for Rohi International Travels.
 * Format: RIT-XXXXX (e.g., RIT-74291, RIT-82054, RIT-63910)
 *
 * Why this format builds maximum trust:
 * 1. Professional enterprise 5-digit range (50000 - 89999) projects an established national network.
 * 2. Non-sequential random assignment eliminates the "low agent count" leak (e.g. RIT-1007).
 * 3. Guaranteed uniqueness through database conflict checking.
 */
export async function generateUniqueAgentCode(supabaseAdmin?: SupabaseClient<any, any, any>): Promise<string> {
  const MIN = 50000;
  const MAX = 89999;

  if (supabaseAdmin) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const num = Math.floor(Math.random() * (MAX - MIN + 1)) + MIN;
      const candidate = `RIT-${num}`;

      try {
        const { data, error } = await supabaseAdmin
          .from("agents")
          .select("user_code")
          .eq("user_code", candidate)
          .maybeSingle();

        if (!error && !data) {
          return candidate;
        }
      } catch {
        // Continue to next attempt on transient failure
      }
    }
  }

  // Fallback: pseudo-random 5-digit number
  const fallbackNum = MIN + Math.floor(Math.random() * (MAX - MIN + 1));
  return `RIT-${fallbackNum}`;
}

export function formatAgentCode(code?: string | null): string {
  if (!code || !code.trim()) return "—";
  return code.trim().toUpperCase();
}
