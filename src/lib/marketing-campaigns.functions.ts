import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Json } from "@/integrations/supabase/types";

export type MarketingCampaignRecord = Record<string, Json> & {
  id: string;
  createdAt: string;
};

async function requireMarketingAccess() {
  const { requirePanelTab } = await import("./panel-gate");
  await requirePanelTab(["marketing"]);
}

function cleanCampaign(value: Record<string, unknown>) {
  const { instructions: _legacyInstructions, ...campaign } = value;
  if (typeof campaign.id !== "string" || !campaign.id.trim()) {
    throw new Error("Every saved campaign must have an ID.");
  }
  const json = JSON.stringify(campaign);
  if (json.length > 4_000_000) {
    throw new Error("This campaign is too large to save. Remove its embedded image and try again.");
  }
  return campaign;
}

export const listMarketingCampaigns = createServerFn({ method: "GET" }).handler(async () => {
  await requireMarketingAccess();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient)
    .from("marketing_campaigns")
    .select("id,payload,created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load saved campaigns: " + error.message);
  return (data ?? []).map((row): MarketingCampaignRecord => {
    const payload = row.payload && typeof row.payload === "object" && !Array.isArray(row.payload)
      ? row.payload as Record<string, Json>
      : {};
    return {
      ...payload,
      id: row.id,
      createdAt: typeof payload.createdAt === "string" ? payload.createdAt : row.created_at,
    };
  });
});

export const upsertMarketingCampaigns = createServerFn({ method: "POST" })
  .validator((value: unknown) => z.object({
    campaigns: z.array(z.record(z.string(), z.unknown())).max(50),
  }).parse(value))
  .handler(async ({ data }) => {
    await requireMarketingAccess();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = data.campaigns.map((item) => {
      const campaign = cleanCampaign(item);
      return {
        id: campaign.id as string,
        payload: JSON.parse(JSON.stringify(campaign)) as Json,
        created_at: typeof campaign.createdAt === "string" ? campaign.createdAt : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    });
    if (!rows.length) return { saved: 0 };
    const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient).from("marketing_campaigns").upsert(rows, { onConflict: "id" });
    if (error) throw new Error("Could not save campaigns to the website: " + error.message);
    return { saved: rows.length };
  });

export const deleteMarketingCampaign = createServerFn({ method: "POST" })
  .validator((value: unknown) => z.object({ id: z.string().min(1).max(200) }).parse(value))
  .handler(async ({ data }) => {
    await requireMarketingAccess();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient).from("marketing_campaigns").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete campaign: " + error.message);
    return { ok: true as const };
  });
