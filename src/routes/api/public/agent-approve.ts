import { createFileRoute } from "@tanstack/react-router";
import { verifyApprovalToken, sendMail, agentApprovedEmail, SITE_URL } from "@/lib/agent-admin-helpers";

export const Route = createFileRoute("/api/public/agent-approve")({
  server: {
    handlers: {
      // Email scanners and link-preview bots routinely open GET links. GET only
      // displays a confirmation page; the state-changing action is POST-only.
      GET: async ({ request }) => {
        const token = new URL(request.url).searchParams.get("token") ?? "";
        const verified = await verifyApprovalToken(token);
        if (!verified.ok) return htmlPage("Invalid or expired link", "This approval link is not valid.", false);
        const action = verified.status === "approved" ? "approve" : "reject";
        const title = verified.status === "approved" ? "Approve this agency?" : "Reject this agency?";
        return new Response(confirmationPage(title, action, token), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store, max-age=0",
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
          },
        });
      },
      POST: async ({ request }) => {
        const length = Number(request.headers.get("content-length") ?? "0");
        if (length > 4096) return new Response("Request too large", { status: 413 });
        const form = await request.formData();
        const token = String(form.get("token") ?? "");
        const verified = await verifyApprovalToken(token);
        if (!verified.ok) return htmlPage("Invalid or expired link", "This approval link is not valid or has expired.", false);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: agent, error } = await supabaseAdmin
          .from("agents")
          .update({ status: verified.status })
          .eq("user_id", verified.userId)
          .eq("status", "pending")
          .select("agency_name, contact_person, email, status")
          .maybeSingle();

        if (error || !agent) return htmlPage("Agency not found", "We couldn't find that agency.", false);

        if (verified.status === "approved") {
          const loginUrl = `${SITE_URL.replace(/\/$/, "")}/agent/login`;
          await sendMail(
            agent.email,
            `Your agency ${agent.agency_name} has been approved`,
            agentApprovedEmail(agent.agency_name, agent.contact_person, loginUrl),
          );
          return htmlPage("Agency approved", `${agent.agency_name} has been approved and notified by email.`, true);
        }
        return htmlPage("Agency rejected", `${agent.agency_name} has been marked as rejected.`, true);
      },
    },
  },
});

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

function confirmationPage(title: string, action: string, token: string) {
  const safeTitle = escapeHtml(title);
  const safeAction = escapeHtml(action);
  const safeToken = escapeHtml(token);
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title></head>
  <body style="font-family:system-ui,Arial,sans-serif;background:#f3f4f6;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px">
    <main style="background:white;padding:32px;border-radius:14px;max-width:440px;text-align:center">
      <h1>${safeTitle}</h1><p>Confirm that you want to ${safeAction} this agent application.</p>
      <form method="post"><input type="hidden" name="token" value="${safeToken}"><button type="submit" style="padding:12px 24px;border:0;border-radius:24px;background:#0b2545;color:white;font-weight:700;cursor:pointer">Confirm ${safeAction}</button></form>
      <p style="font-size:12px;color:#666">This secure link expires after 24 hours.</p>
    </main>
  </body></html>`;
  return html;
}

function htmlPage(title: string, body: string, ok: boolean) {
  const color = ok ? "#059669" : "#dc2626";
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <style>body{font-family:system-ui,Arial,sans-serif;background:#f3f4f6;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px}.card{background:#fff;padding:32px 28px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.08);max-width:420px;text-align:center}h1{margin:0 0 8px;color:${color};font-size:22px}p{margin:0 0 16px;color:#374151;font-size:15px}a{color:#0b2545;font-weight:600}</style>
    </head><body><div class="card"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p><p><a href="/admin/agents">Open admin panel</a></p></div></body></html>`;
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  } });
}
