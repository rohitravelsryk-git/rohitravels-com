import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  SITE_URL,
  signApprovalToken,
  sendMail,
  newAgentAdminEmail,
  agentWelcomeEmail,
} from "./agent-admin-helpers";

const registerSchema = z.object({
  agency_name: z.string().trim().min(1).max(160),
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  contact_person: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(100),
  country_code: z.string().trim().min(1).max(8),
  cell_number: z.string().trim().min(1).max(40),
  office_address: z.string().trim().min(1).max(500),
});

export const registerAgent = createServerFn({ method: "POST" })
  .validator((data) => registerSchema.parse(data))
  .handler(async ({ data }) => {
    const { consumeRateLimit, rateLimitedResponse } = await import("./rate-limit.server");
    const email = data.email.trim().toLowerCase();
    if (!(await consumeRateLimit({ scope: "agent-register", identity: email, limit: 5, windowSeconds: 3600 }))) {
      return rateLimitedResponse();
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const agencyName = data.agency_name.trim();

    // Uniqueness: no two agencies with the same name or the same email.
    const { data: dupes } = await supabaseAdmin
      .from("agents")
      .select("agency_name, email");
    for (const d of (dupes ?? []) as { agency_name: string; email: string }[]) {
      if (d.agency_name?.trim().toLowerCase() === agencyName.toLowerCase()) {
        throw new Error("An agency is already registered with this agency name.");
      }
      if (d.email?.trim().toLowerCase() === email) {
        throw new Error("An agency is already registered with this email address.");
      }
    }

    // Create an unverified signup and send the one-time Supabase confirmation link.
    // Never auto-confirm an email supplied by an unauthenticated registration form.
    const base = SITE_URL.replace(/\\/$/, "");
    const { data: signup, error: createErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "signup",
      email,
      password: data.password,
      data: { agency_name: agencyName },
      options: { redirectTo: `${base}/agent/login` },
    });
    const verificationLink = signup?.properties?.action_link;
    if (createErr || !signup?.user || !verificationLink) {
      throw new Error(createErr?.message ?? "Could not create a verified signup link");
    }

    const userId = signup.user.id;

    // High-trust professional agency code, e.g. RIT-74291
    const { generateUniqueAgentCode } = await import("./agent-code");
    const userCode = await generateUniqueAgentCode(supabaseAdmin);

    const { error: insErr } = await supabaseAdmin.from("agents").insert({
      user_id: userId,
      agency_name: agencyName,
      email,
      contact_person: data.contact_person,
      city: data.city,
      country_code: data.country_code,
      cell_number: data.cell_number,
      office_address: data.office_address,
      user_code: userCode,
    } as never);
    if (insErr) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      if (/duplicate|unique/i.test(insErr.message)) {
        throw new Error("An agency with this name or email already exists.");
      }
      throw new Error(insErr.message);
    }

    const details = {
      agency_name: agencyName,
      contact_person: data.contact_person,
      email,
      city: data.city,
      country_code: data.country_code,
      cell_number: data.cell_number,
      office_address: data.office_address,
      user_code: userCode,
    };
    const base = SITE_URL.replace(/\/$/, "");

    const verificationMail = await sendMail(
      email,
      "Verify your Rohi Travels B2B agent email",
      agentWelcomeEmail(details, base, verificationLink),
    );
    if (!verificationMail.sent) {
      await supabaseAdmin.from("agents").delete().eq("user_id", userId);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error("Could not send the email verification link. Please try again later.");
    }

    // Notify admin with one-click approve/reject links + newsletter receipt to registrant.
    try {
      const { data: creds } = await supabaseAdmin
        .from("admin_credentials")
        .select("recovery_email")
        .eq("id", true)
        .maybeSingle();
      const adminEmail = creds?.recovery_email ?? "rohitravelsryk@gmail.com";
      const approveLink = `${base}/api/public/agent-approve?token=${await signApprovalToken(userId, "approved")}`;
      const rejectLink = `${base}/api/public/agent-approve?token=${await signApprovalToken(userId, "rejected")}`;
      await sendMail(
        adminEmail,
        `New agency registration: ${agencyName} (${userCode})`,
        newAgentAdminEmail(details, approveLink, rejectLink, `${base}/admin/agents`),
      );
    } catch { /* email failure must not block signup */ }

    return { ok: true, user_code: userCode, agency_name: agencyName, email };
  });

