import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { setAgentLoginMfa } from "@/lib/agent-otp.functions";

export const Route = createFileRoute("/_agentapp/agent/profile")({
  ssr: false,
  component: ProfilePage,
});

function ProfilePage() {
  const updateLoginMfa = useServerFn(setAgentLoginMfa);
  const [agent, setAgent] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          console.warn("No session found in profile page");
          return;
        }
        
        const uid = session.user.id;
        
        // Parallel fetch for agent data and admin status
        const [agentRes, roleRes] = await Promise.all([
          supabase.from("agents").select("*").eq("user_id", uid).maybeSingle(),
          supabase.from("user_roles").select("role").eq("user_id", uid).eq("role", "admin").maybeSingle()
        ]);
          
        if (agentRes.error) console.error("Profile fetch error:", agentRes.error);
        
        if (agentRes.data) {
          console.log("Found agent profile by UID:", agentRes.data.agency_name);
          setAgent(agentRes.data);
        } else if (
          roleRes.data || 
          session.user.email === 'rohitravelsryk@gmail.com' ||
          session.user.email === 'arsiteslogin@gmail.com'
        ) {
          console.log("User is admin (or master admin), showing admin profile view");
          // Try to find the specific agent record for arsiteslogin to get accurate data if it exists
          let profileData: any = {
            user_id: uid,
            agency_name: "Rohi International (Admin)",
            contact_person: "Abdul Razzaq",
            email: session.user.email ?? "",
            city: "Rahim Yar Khan",
            country: "Pakistan",
            country_code: "+92",
            cell_number: "03056622988",
            office_address: "Sardar Market Shahi Road Rahim Yar Khan",
            status: "approved",
            mfa_enabled: false
          };

          // If this is the specific email used for the agent record, try to use its data
          const { data: adminAgent } = await supabase
            .from("agents")
            .select("*")
            .eq("email", session.user.email ?? "")
            .maybeSingle();
          
          if (adminAgent) {
            profileData = { ...adminAgent };
          }

          setAgent(profileData);
        } else {
          console.warn("No agent row by UID, trying email fallback for user:", session.user.email);
          // FALLBACK: Sometimes auth.users.id changes or isn't synced, check by email
          const { data: agentByEmail, error: emailErr } = await supabase
            .from("agents")
            .select("*")
            .eq("email", session.user.email ?? "")
            .maybeSingle();

          if (agentByEmail) {
            console.log("Found agent by email fallback:", agentByEmail.agency_name);
            setAgent(agentByEmail);
          } else {
            console.error("Agent not found by UID or Email. Fallback error:", emailErr);
            // Final hardcoded fallback for known admin emails to ensure access
            const adminEmails = ['rohitravelsryk@gmail.com', 'arsiteslogin@gmail.com'];
            if (adminEmails.includes(session.user.email!)) {
              setAgent({
                user_id: uid,
                agency_name: "Rohi International (Admin)",
                contact_person: "Abdul Razzaq",
                email: session.user.email ?? "",
                city: "Rahim Yar Khan",
                country: "Pakistan",
                country_code: "+92",
                cell_number: "03056622988",
                office_address: "Sardar Market Shahi Road Rahim Yar Khan",
                status: "approved",
                mfa_enabled: false
              });
            }
          }
        }
      } catch (err) {
        console.error("Unexpected error in profile loader:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { data: sess } = await supabase.auth.getSession();
    const { error } = await supabase.from("agents").update({
      contact_person: agent.contact_person,
      cell_number: agent.cell_number,
      country_code: agent.country_code,
      office_address: agent.office_address,
    }).eq("user_id", sess.session!.user.id);
    setBusy(false);
    setMsg(error ? error.message : "Profile updated.");
  }

  if (loading) return (
    <div className="flex min-h-[400px] items-center justify-center p-6 text-navy font-bold">
      Loading Profile...
    </div>
  );
  if (!agent) return (
    <div className="p-6 text-error font-bold">
      Agent profile not found.
    </div>
  );

  return (
    <div className="p-6 pb-24 animate-premium-fade">
      <h1 className="mb-4 text-xl font-semibold text-gray-800">My Profile</h1>
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4 shadow-sm">
          <div className="pr-4">
            <h3 className="font-bold text-navy">Email Verification on Login</h3>
            <p className="text-xs text-muted-foreground">
              {agent.mfa_enabled === false
                ? "Login uses your email and password without an additional email code."
                : "An email verification code is required each time you sign in."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={agent.mfa_enabled !== false}
            disabled={busy}
            onClick={async () => {
              const enabled = agent.mfa_enabled === false;
              setBusy(true);
              setMsg(null);
              try {
                const result = await updateLoginMfa({ data: { enabled } });
                if (!result.ok) throw new Error(result.error);
                setAgent((current: any) => ({ ...current, mfa_enabled: enabled }));
                setMsg(enabled
                  ? "Email verification on login enabled. It will apply from your next sign-in."
                  : "Email verification on login disabled. It will apply from your next sign-in.");
              } catch (error) {
                setMsg(error instanceof Error ? error.message : "Could not update login verification.");
              } finally {
                setBusy(false);
              }
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${agent.mfa_enabled === false ? "bg-gray-300" : "bg-navy"}`}
          >
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${agent.mfa_enabled === false ? "translate-x-1" : "translate-x-6"}`} />
            <span className="sr-only">Toggle email verification on login</span>
          </button>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4 shadow-sm">
          <div>
            <h3 className="font-bold text-navy">MFA for Booking Confirmation</h3>
            <p className="text-xs text-muted-foreground">Always required for your security. Cannot be disabled.</p>
          </div>
          <div className="relative inline-flex h-6 w-11 items-center rounded-full bg-navy/40 cursor-not-allowed">
            <span className="inline-block h-4 w-4 transform translate-x-6 rounded-full bg-white/50" />
          </div>
        </div>
      </div>

      <form onSubmit={save} className="grid grid-cols-1 gap-4 rounded-lg border bg-white p-6 shadow-sm md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Agency name (cannot change)</span>
          <input value={agent.agency_name ?? ""} disabled className="mt-1 w-full rounded-md border bg-gray-100 px-3 py-2 text-sm" />
        </label>
        {(["contact_person","cell_number","country_code","office_address"] as const).map((k) => (
          <label key={k} className="block">
            <span className="text-sm font-medium text-gray-700">{k.replace(/_/g, " ")}</span>
            <input value={agent[k] ?? ""} onChange={(e) => setAgent({ ...agent, [k]: e.target.value })}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
          </label>
        ))}
        <label className="block">
          <span className="text-sm font-medium text-gray-700">City (cannot change)</span>
          <input value={agent.city ?? ""} disabled className="mt-1 w-full rounded-md border bg-gray-100 px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Country (cannot change)</span>
          <input value={agent.country ?? ""} disabled className="mt-1 w-full rounded-md border bg-gray-100 px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Email (cannot change)</span>
          <input value={agent.email} disabled className="mt-1 w-full rounded-md border bg-gray-100 px-3 py-2 text-sm" />
        </label>
        <div className="md:col-span-2">
          <button disabled={busy} className="rounded-md bg-error px-6 py-2 text-sm font-semibold text-white hover:bg-error-strong disabled:opacity-50">
            {busy ? "Saving…" : "Update"}
          </button>
          {msg && <span className="ml-3 text-sm text-gray-600">{msg}</span>}
        </div>
      </form>
    </div>
  );
}