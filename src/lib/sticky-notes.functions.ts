import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const getStickyNote = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getPanelCaller } = await import("./panel-gate");
    const panel = await getPanelCaller().catch(() => null);

    const { data, error } = await supabaseAdmin
      .from("b2b_sticky_notes")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) return null;
    const row = data[0];
    // Only administrators and staff allowed the sticky-notes section see drafts; everyone else sees the note only while it is switched on.
    if (panel && (panel.role === "admin" || panel.tabs.includes("sticky-notes"))) return row;
    return row.is_enabled ? row : null;
  });

export const updateStickyNote = createServerFn({ method: "POST" })
  .validator((data: unknown) => 
    z.object({
      content: z.string(),
      is_enabled: z.boolean()
    }).parse(data)
  )
  .handler(async ({ data }) => {
    const { requirePanelTab } = await import("./panel-gate");
    await requirePanelTab(["sticky-notes"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("b2b_sticky_notes")
      .select("id")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);

    if (existing) {
      const { error } = await supabaseAdmin
        .from("b2b_sticky_notes")
        .update({
          content: data.content,
          is_enabled: data.is_enabled,
          updated_at: new Date().toISOString()
        })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("b2b_sticky_notes")
        .insert({
          content: data.content,
          is_enabled: data.is_enabled
        });
      if (error) throw new Error(error.message);
    }

    return { success: true };
  });
