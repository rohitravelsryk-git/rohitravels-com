import { defineTool } from "@lovable.dev/mcp-js";

export default defineTool({
  name: "list_vouchers",
  title: "List public voucher inventory",
  description:
    "Return voucher inventory to authorized Rohi administrators, permitted staff, or approved agents. Does not include passenger names, PNRs, agent names, voucher amounts, or notes.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async () => {
    const { requirePanelTabOrApprovedAgent } = await import("@/lib/panel-gate");
    await requirePanelTabOrApprovedAgent(["vouchers"]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("vouchers")
      .select("id,sr,airline,expiry_date,created_at,updated_at")
      .order("sr", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    const rows = data ?? [];
    return {
      content: [{ type: "text", text: `Loaded ${rows.length} vouchers.` }],
      structuredContent: { vouchers: rows },
    };
  },
});
