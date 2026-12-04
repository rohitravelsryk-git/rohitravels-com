// Moved node:crypto imports to server-only functions to fix browser runtime error
import { brandedEmailHtml, emailRows, escapeEmailHtml } from "./email-templates/brand-html";

export const SITE_URL =
  (typeof process !== "undefined" ? process.env.PUBLIC_SITE_URL : undefined) ?? "https://rohitravels.com";

function secret() {
  const s = typeof process !== "undefined" ? (process.env.ROHI_SESSION_SECRET || process.env.SESSION_SECRET) : undefined;
  if (!s) throw new Error("ROHI_SESSION_SECRET is not configured");
  return s;
}

const APPROVAL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export async function signApprovalToken(userId: string, status: "approved" | "rejected") {
  const { createHmac } = await import("node:crypto");
  const expiresAt = Date.now() + APPROVAL_TOKEN_TTL_MS;
  const payload = `${userId}:${status}:${expiresAt}`;
  const sig = createHmac("sha256", secret()).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export async function verifyApprovalToken(token: string): Promise<
  | { ok: true; userId: string; status: "approved" | "rejected" }
  | { ok: false }
> {
  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const [b64, sig, extra] = token.split(".");
  if (!b64 || !sig || extra !== undefined || !/^[a-f0-9]{64}$/i.test(sig)) return { ok: false };
  let payload: string;
  try { payload = Buffer.from(b64, "base64url").toString("utf8"); } catch { return { ok: false }; }
  const expected = createHmac("sha256", secret()).update(payload).digest();
  const actual = Buffer.from(sig, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return { ok: false };
  const [userId, status, expiry, extraPayload] = payload.split(":");
  if (!userId || (status !== "approved" && status !== "rejected") || !expiry || extraPayload !== undefined) {
    return { ok: false };
  }
  const expiresAt = Number(expiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt < Date.now()) return { ok: false };
  return { ok: true, userId, status };
}

export async function sendMail(to: string, subject: string, html: string) {
  const { sendAppMail } = await import("./mailer");
  return sendAppMail({ to, subject, html, label: "agent-portal" });
}

export function agentApprovedEmail(agencyName: string, contactPerson: string, loginUrl: string) {
  return brandedEmailHtml({
    category: "B2B AGENT PORTAL",
    title: `Welcome aboard, ${escapeEmailHtml(contactPerson)}!`,
    intro: `Your agency <strong>${escapeEmailHtml(agencyName)}</strong> has been approved. You can now access live group fares, bookings, and agent services.`,
    action: { label: "Sign in to portal", url: loginUrl },
    body: `<p style="color:#78716C;font-size:12px;line-height:19px">Fallback URL: ${escapeEmailHtml(loginUrl)}</p>`,
  });
}

/** Newsletter-style welcome/receipt sent to the registrant. */
export function agentWelcomeEmail(a: {
  agency_name: string; contact_person: string; email: string; city: string;
  country_code: string; cell_number: string; office_address: string; user_code: string;
}, siteUrl: string, verificationLink: string) {
  return brandedEmailHtml({
    category: "B2B AGENT PORTAL",
    title: "Verify your email to complete registration",
    intro: `Dear <strong>${escapeEmailHtml(a.contact_person)}</strong>, we received the registration for <strong>${escapeEmailHtml(a.agency_name)}</strong>. Confirm that you own this email address before signing in. Your agency application will remain pending KYC review.`,
    body: emailRows([["Agency ID", a.user_code], ["Agency", a.agency_name], ["Contact Person", a.contact_person], ["Email", a.email], ["Phone", `${a.country_code} ${a.cell_number}`], ["City", a.city], ["Address", a.office_address]]),
    action: { label: "Verify email address", url: verificationLink },
    body: `<p style="color:#78716C;font-size:12px;line-height:19px">After verification, sign in at ${escapeEmailHtml(`${siteUrl}/agent/login`)}. If you did not submit this registration, ignore this message.</p>`,
  });
}

export function newAgentAdminEmail(a: {
  agency_name: string; contact_person: string; email: string; city: string;
  country_code: string; cell_number: string; office_address: string; user_code?: string;
}, approveLink: string, rejectLink: string, panelLink: string) {
  return brandedEmailHtml({
    category: "ADMIN & STAFF OPERATIONS",
    title: "New agent registration pending KYC",
    intro: "A new B2B agency application requires review.",
    body: emailRows([...(a.user_code ? [["Agency Code", a.user_code] as [string, string]] : []), ["Agency", a.agency_name], ["Contact Person", a.contact_person], ["Email", a.email], ["Phone", `${a.country_code} ${a.cell_number}`], ["City", a.city], ["Address", a.office_address]]),
    action: { label: "Approve agent", url: approveLink },
    secondaryAction: { label: "Reject agent", url: rejectLink },
  }) + `<!-- Admin panel: ${escapeEmailHtml(panelLink)} -->`;
}


function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
