import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { seatsTotal, seatsAvailable } from "./seat-capacity";

/**
 * Mandatory email OTP verification for every B2B Agent Portal booking.
 *
 * `requestBookingOtp` emails a 6-digit code (hashed + expiring in the DB) to the
 * logged-in agent's registered address. `verifyBookingOtp` returns a signed,
 * short-lived grant, and `createVerifiedBooking` refuses to insert the booking
 * without that grant — so the OTP step cannot be bypassed from the frontend.
 */

async function sendCode(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: agent } = await supabaseAdmin
    .from("agents")
    .select("agency_name, email")
    .eq("user_id", userId)
    .maybeSingle();

  if (!agent?.email) return { ok: false as const, error: "No registered email found for your agency." };

  const { createLoginOtp } = await import("./login-otp.server");
  const otp = await createLoginOtp({
    purpose: "agent",
    subject: userId,
    email: agent.email,
    who: agent.agency_name ?? agent.email,
    kind: "booking",
  });
  if (!otp.sent) return { ok: false as const, error: otp.error ?? "Could not send the verification code." };
  return {
    ok: true as const,
    challenge: otp.challenge,
    maskedEmail: otp.maskedEmail,
    expiresInSeconds: 600,
  };
}

export const requestBookingOtp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAgentMfaSession } = await import("./agent-mfa.server");
    await assertAgentMfaSession(context.userId, (context.claims as any)?.session_id);
    return sendCode(context.userId);
  });

export const resendBookingOtp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAgentMfaSession } = await import("./agent-mfa.server");
    await assertAgentMfaSession(context.userId, (context.claims as any)?.session_id);
    return sendCode(context.userId);
  });

export const verifyBookingOtp = createServerFn({ method: "POST" })
  .validator((d: { challenge: string; code: string }) =>
    z.object({ challenge: z.string().uuid(), code: z.string().regex(/^\d{6}$/) }).parse(d),
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAgentMfaSession } = await import("./agent-mfa.server");
    await assertAgentMfaSession(context.userId, (context.claims as any)?.session_id);
    const { consumeLoginOtp } = await import("./login-otp.server");
    const res = await consumeLoginOtp({ challenge: data.challenge, code: data.code, purpose: "agent" });
    if (!res.ok) return { ok: false as const, error: res.error };
    if (res.subject !== context.userId) {
      return { ok: false as const, error: "This code does not belong to your session." };
    }
    const { issueBookingGrant } = await import("./booking-grant.server");
    return { ok: true as const, grant: issueBookingGrant(context.userId) };
  });

const bookingInput = z.object({
  grant: z.string().min(10),
  fare_id: z.string().uuid(),
  fare_snapshot: z.any(),
  seats: z.number().int().min(1).max(200),
  passenger_names: z.string().min(3),
  contact_phone: z.string().max(60),
  attachments: z
    .array(
      z.object({
        name: z.string(),
        path: z.string(),
        size: z.number(),
        type: z.string(),
        kind: z.string(),
      }),
    )
    .max(40),
});

export const createVerifiedBooking = createServerFn({ method: "POST" })
  .validator((d: unknown) => bookingInput.parse(d))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAgentMfaSession } = await import("./agent-mfa.server");
    await assertAgentMfaSession(context.userId, (context.claims as any)?.session_id);
    const { verifyBookingGrant } = await import("./booking-grant.server");
    const grant = verifyBookingGrant(data.grant, context.userId);
    if (!grant.ok) return { ok: false as const, error: grant.error };

    // Approval is re-read on every booking so a withdrawn agency cannot keep booking on an old sign-in.
    {
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const { data: agentRow } = await db.from("agents").select("status").eq("user_id", context.userId).maybeSingle();
      if ((agentRow as { status?: string } | null)?.status !== "approved") {
        return { ok: false as const, error: "Your agency account is not approved for bookings." };
      }
    }

    const { consumeRateLimit, rateLimitedResponse } = await import("./rate-limit.server");
    if (!(await consumeRateLimit({ scope: "agent-booking-create", identity: context.userId, limit: 5, windowSeconds: 15 * 60 }))) {
      return rateLimitedResponse();
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Group → Self bookings inherit the PNR from the authoritative Admin Fare record.
    // Use the service client only after the caller's session and signed grant are verified.
    let snapshot = data.fare_snapshot ?? {};
    const { data: fareRow } = await supabaseAdmin
      .from("fares")
      .select("group_type, pnr, seats")
      .eq("id", data.fare_id)
      .maybeSingle();
    const fare = fareRow as { group_type?: string | null; pnr?: string | null; seats?: string | null } | null;
    if (fare && (fare.group_type ?? "").toLowerCase() === "self") {
      snapshot = { ...snapshot, group_type: "self", pnr: (fare.pnr ?? "").trim().toUpperCase() };

      // Self-group fares have a fixed seat inventory: the same rule the booking popup shows,
      // enforced here so a request cannot hold more seats than the fare has left.
      const total = seatsTotal(fare.seats);
      if (total > 0) {
        const [{ data: held, error: heldErr }, { data: ticketed, error: ticketErr }] = await Promise.all([
          supabaseAdmin.from("agent_bookings").select("seats").eq("fare_id", data.fare_id).in("status", ["submitted", "pending", "on hold"]),
          supabaseAdmin.from("group_tickets").select("seats").eq("fare_id", data.fare_id),
        ]);
        if (heldErr || ticketErr) return { ok: false as const, error: "Seat availability could not be checked. Please try again." };
        const taken = [...((held ?? []) as { seats?: number | null }[]), ...((ticketed ?? []) as { seats?: number | null }[])]
          .reduce((sum, r) => sum + (Number(r.seats) || 0), 0);
        const available = seatsAvailable(total, taken);
        if (data.seats > available) {
          return { ok: false as const, error: `Only ${available} seat${available === 1 ? "" : "s"} available for this fare.` };
        }
      }
    }

    const { data: inserted, error } = await supabaseAdmin
      .from("agent_bookings")
      .insert({
        agent_user_id: context.userId,
        fare_id: data.fare_id,
        fare_snapshot: snapshot,

        seats: data.seats,
        passenger_names: data.passenger_names,
        contact_phone: data.contact_phone,
        fare_on_demand: "",
        // Status, payment/ticket state and document arrays are database defaults.
        // The authenticated client is not granted write access to those columns.
      } as never)
      .select("id")
      .single();

    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const, bookingId: (inserted as { id: string }).id };
  });
