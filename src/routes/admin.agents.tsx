import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  listAgentsAdmin, 
  setAgentStatusAdmin, 
  updateAgentAdmin, 
  deleteAgentAdmin, 
  createAgentAdmin,
  setAgentPasswordAdmin, 
  type AgentRow, 
  setRegistrationVisibility, 
  getRegistrationVisibility 
} from "@/lib/agent-admin.functions";
import { checkAdminUnlocked, adminLogout } from "@/lib/fares.functions";
import { AdminTabs } from "@/components/AdminTabs";
import { AdminNotifications } from "@/components/AdminNotifications";
import { AdminHeaderExtras } from "@/components/AdminHeaderExtras";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Home, Users, LogOut, Plus, Trash2, X, Check, AlertCircle, KeyRound } from "lucide-react";
import { validateAdminOpen } from "@/lib/admin-deeplink";
import { formatDateShort } from "@/lib/date-format";
import { SimplePager, paginate } from "@/components/ui/simple-pager";

export const Route = createFileRoute("/admin/agents")({
  ssr: false,
  validateSearch: validateAdminOpen,
  head: () => ({
    meta: [{ title: "Manage Agents — Rohi Admin" }],
  }),
  component: AdminAgentsPage,
});

function AdminAgentsPage() {
  const check = useServerFn(checkAdminUnlocked);
  const gate = useQuery({
    queryKey: ["admin", "status"],
    queryFn: () => check(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (gate.isLoading) return <div className="p-10 text-center text-white/70">Loading…</div>;
  if (!gate.data?.unlocked) {
    return (
      <div className="min-h-screen bg-navy p-10 text-center text-white animate-premium-fade">
        <p>Admin session required.</p>
        <Link to="/admin" className="mt-4 inline-block rounded bg-gold px-4 py-2 text-navy font-semibold">Go to admin login →</Link>
      </div>
    );
  }
  return <AgentsInner />;
}

function AgentsInner() {
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  async function onLogout() {
    await logout();
    router.navigate({ to: "/admin" });
  }
  const qc = useQueryClient();
  const list = useServerFn(listAgentsAdmin);
  const setStatus = useServerFn(setAgentStatusAdmin);
  const setVisibility = useServerFn(setRegistrationVisibility);
  const getVisibility = useServerFn(getRegistrationVisibility);
  const deleteAgent = useServerFn(deleteAgentAdmin);
  const createAgent = useServerFn(createAgentAdmin);
  const setAgentPassword = useServerFn(setAgentPasswordAdmin);

  const q = useQuery({
    queryKey: ["admin-agents"],
    queryFn: () => list(),
    staleTime: 60 * 1000,
  });
  const visibilityQ = useQuery({ queryKey: ["admin-registration-visibility"], queryFn: () => getVisibility() });
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

  const [isAdding, setIsAdding] = useState(false);
  const [newAgent, setNewAgent] = useState<any>({
    agency_name: "", contact_person: "", email: "", city: "", country_code: "+92", cell_number: ""
  });
  const [createdAgent, setCreatedAgent] = useState<{ email: string; pass: string } | null>(null);

  const mut = useMutation({
    mutationFn: (v: { user_id: string; status: "approved" | "rejected" | "pending" }) => setStatus({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-agents"] }),
  });

  const updateAgent = useServerFn(updateAgentAdmin);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [passwordAgent, setPasswordAgent] = useState<AgentRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const saveMut = useMutation({
    mutationFn: (v: any) => updateAgent({ data: v }),
    onSuccess: () => { setEditId(null); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (e: any) => alert(e?.message ?? "Update failed"),
  });

  const passwordMut = useMutation({
    mutationFn: (v: { user_id: string; password: string }) => setAgentPassword({ data: v }),
    onSuccess: () => {
      setPasswordAgent(null);
      setNewPassword("");
      setConfirmPassword("");
      alert("Agent password changed successfully. Share the new password with the agent securely.");
    },
    onError: (e: any) => alert(e?.message ?? "Password change failed"),
  });

  const deleteMut = useMutation({
    mutationFn: (user_id: string) => deleteAgent({ data: { user_id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-agents"] }),
    onError: (e: any) => alert(e?.message ?? "Deletion failed"),
  });

  const createMut = useMutation({
    mutationFn: (v: any) => createAgent({ data: v }),
    onSuccess: (res: any) => {
      setCreatedAgent({ email: res.email || newAgent.email, pass: res.tempPassword });
      setIsAdding(false);
      setNewAgent({ agency_name: "", contact_person: "", email: "", city: "", country_code: "+92", cell_number: "" });
      qc.invalidateQueries({ queryKey: ["admin-agents"] });
    },
    onError: (e: any) => alert(e?.message ?? "Creation failed"),
  });


  const rows = (q.data ?? []).filter((a) => filter === "all" || a.status === filter);
  const pendingRows = (q.data ?? []).filter((a) => a.status === "pending");
  const pendingCount = pendingRows.length;

  const [agentsPage, setAgentsPage] = useState(1);
  useEffect(() => {
    setAgentsPage(1);
  }, [filter]);
  const { pageItems: pagedRows, totalPages: agentsTotalPages, safePage: agentsSafePage } = paginate(rows, agentsPage, 25);

  // A registration notice links straight to this page with ?open=<user id>. The
  // table has no details dialog, so the row is scrolled into view and ringed —
  // its Approve / Reject buttons are the work being asked for.
  const { open: openAgent } = Route.useSearch();
  const [highlight, setHighlight] = useState<string | null>(null);
  useEffect(() => {
    if (!openAgent || highlight === openAgent) return;
    const el = document.getElementById(`agent-${openAgent}`);
    if (!el) return;
    setHighlight(openAgent);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAgent, highlight, q.data]);



  return (
    <div className="min-h-screen bg-secondary/30">
      <header className="border-b border-[rgba(255,255,255,0.10)] bg-navy text-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-white" />
            <div>
              <p className="font-sans text-lg font-semibold">Admin Panel</p>
              <p className="text-[11px] font-medium text-white/70">Manage and approve agency registrations</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <AdminHeaderExtras />
            <a href="/" className="inline-flex items-center gap-1.5 rounded-full border border-[#3d3d3a] bg-[#262624] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:border-[#55554f] hover:bg-[#34342f]"><Home className="h-3.5 w-3.5" /> Home</a>
            <button onClick={onLogout} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
        <AdminTabs />
      </header>

      <main className="mx-auto max-w-[1600px] p-4 space-y-4">
        {/* AdminNotifications is now globally mounted in __root */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-md bg-navy px-4 py-2 text-sm font-bold uppercase tracking-wider text-white">
            <Users className="h-4 w-4" /> Registered Agents
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">{q.data?.length ?? 0}</span>
          </div>
          <button
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-bold text-navy hover:bg-gold/90"
          >
            <Plus className="h-4 w-4" /> Register New Agent
          </button>
        </div>

        {createdAgent && (
          <div className="mb-6 flex items-start gap-4 rounded-xl border border-success bg-success-soft p-4 text-success">
            <Check className="mt-1 h-5 w-5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Agent created successfully!</p>
              <p className="mt-1 text-sm">Email: <span className="font-sans tabular-nums font-bold">{createdAgent.email}</span></p>
              <p className="text-sm">Temporary Password: <span className="font-sans tabular-nums font-bold">{createdAgent.pass}</span></p>
              <p className="mt-2 text-[10px] uppercase font-black opacity-70">Share these details with the agent for their first login.</p>
            </div>
            <button onClick={() => setCreatedAgent(null)} className="text-success hover:text-success-strong">✕</button>
          </div>
        )}

        {passwordAgent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="agent-password-title">
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 id="agent-password-title" className="text-lg font-bold text-navy">Change B2B Agent Password</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{passwordAgent.agency_name} · {passwordAgent.email}</p>
                </div>
                <button type="button" onClick={() => setPasswordAgent(null)} className="rounded p-1 text-muted-foreground hover:bg-secondary" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-50 p-3 text-xs text-amber-900">
                Set a new password directly from the admin panel. No forgot-password email is required. Share it with the agent through a secure channel.
              </p>
              <div className="space-y-3">
                <div>
                  <label htmlFor="agent-new-password" className="mb-1 block text-xs font-semibold text-navy">New password (minimum 12 characters)</label>
                  <input id="agent-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-[#141413]" />
                </div>
                <div>
                  <label htmlFor="agent-confirm-password" className="mb-1 block text-xs font-semibold text-navy">Confirm new password</label>
                  <input id="agent-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-[#141413]" />
                </div>
                {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                  <p className="text-xs font-medium text-error">Passwords do not match.</p>
                )}
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => setPasswordAgent(null)} className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-secondary">Cancel</button>
                <button
                  type="button"
                  disabled={passwordMut.isPending || newPassword.length < 12 || newPassword !== confirmPassword}
                  onClick={() => passwordMut.mutate({ user_id: passwordAgent.user_id, password: newPassword })}
                  className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {passwordMut.isPending ? "Updating..." : "Update Password"}
                </button>
              </div>
            </div>
          </div>
        )}

        {isAdding && (
          <div className="mb-6 overflow-hidden rounded-xl border border-navy/20 bg-card shadow-lg">
            <div className="bg-navy px-6 py-3 text-white">
              <h2 className="text-lg font-sans font-bold">Register New Agency</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Agency Name</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="e.g. Rohi Travels"
                    value={newAgent.agency_name}
                    onChange={(e) => setNewAgent({ ...newAgent, agency_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Contact Person</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="Full Name"
                    value={newAgent.contact_person}
                    onChange={(e) => setNewAgent({ ...newAgent, contact_person: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Email Address</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="agent@example.com"
                    type="email"
                    value={newAgent.email}
                    onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">City</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="e.g. Rahim Yar Khan"
                    value={newAgent.city}
                    onChange={(e) => setNewAgent({ ...newAgent, city: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Country Code</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="+92"
                    value={newAgent.country_code}
                    onChange={(e) => setNewAgent({ ...newAgent, country_code: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Phone Number</label>
                  <input
                    className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-gold focus:ring-1 focus:ring-gold"
                    placeholder="3001234567"
                    value={newAgent.cell_number}
                    onChange={(e) => setNewAgent({ ...newAgent, cell_number: e.target.value })}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setIsAdding(false)}
                  className="rounded-md border border-navy/20 px-6 py-2 text-sm font-bold text-navy hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  disabled={createMut.isPending || !newAgent.email || !newAgent.agency_name}
                  onClick={() => createMut.mutate(newAgent)}
                  className="rounded-md bg-navy px-8 py-2 text-sm font-bold text-white hover:bg-navy/90 disabled:opacity-50"
                >
                  {createMut.isPending ? "Creating..." : "Register Agent"}
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="mb-6 rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-sans text-lg font-bold text-navy">Registration Page Visibility</p>
              <p className="text-sm text-muted-foreground">Hide or show the agent registration button and links on the website.</p>
            </div>
            <button
              disabled={visibilityQ.isLoading}
              onClick={async () => {
                const current = visibilityQ.data?.visible;
                await setVisibility({ data: { visible: !current } });
                qc.invalidateQueries({ queryKey: ["admin-registration-visibility"] });
                qc.invalidateQueries({ queryKey: ["admin", "status"] });
              }}
              className={`h-7 w-12 rounded-full transition-colors ${visibilityQ.data?.visible ? "bg-navy" : "bg-muted"}`}
            >
              <div className={`h-5 w-5 rounded-full bg-white transition-transform shadow-sm ${visibilityQ.data?.visible ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((f) => {
            const count = f === "all" ? (q.data?.length ?? 0) : (q.data ?? []).filter((a) => a.status === f).length;
            const active = filter === f;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                  active ? "border-navy bg-navy text-white" : "border-border bg-card text-navy hover:bg-secondary"
                }`}
              >
                {f} {count > 0 && <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20" : "bg-navy/10"}`}>{count}</span>}
              </button>
            );
          })}
          {pendingCount > 0 && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-warning-soft px-3 py-1 text-xs font-semibold text-warning">
              🔔 {pendingCount} pending approval{pendingCount === 1 ? "" : "s"}
            </span>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
          <table className="min-w-[1100px] text-sm">
            <thead className="bg-navy text-white">
              <tr>
                {["Code", "Agency", "Contact Person", "Email", "Phone", "City", "Registered", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {q.isLoading ? (
                <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">Loading…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">No agents found.</td></tr>
              ) : (

                pagedRows.map((a: AgentRow, i) => {
                  const editing = editId === a.user_id;
                  const inputCls = "w-full min-w-[110px] rounded border border-navy/20 bg-white px-2 py-1 text-xs";
                  return (
                  <tr
                    key={a.user_id}
                    id={`agent-${a.user_id}`}
                    className={
                      highlight === a.user_id
                        ? "bg-warning-soft/60 ring-2 ring-inset ring-gold"
                        : i % 2 ? "bg-secondary/40" : "bg-card"
                    }
                  >
                    <td className="sticky left-0 whitespace-nowrap bg-card px-3 py-3 font-sans tabular-nums text-xs font-bold text-[color:var(--ledger-brown)]">
                      {editing ? (
                        <input
                          className="w-24 rounded border border-border bg-white px-2 py-1 text-xs font-bold uppercase tracking-wider text-[#141413]"
                          value={draft.user_code ?? ""}
                          placeholder="RIT-XXXXX"
                          onChange={(e) => setDraft({ ...draft, user_code: e.target.value.toUpperCase() })}
                        />
                      ) : (
                        a.user_code ?? "—"
                      )}
                      <details className="mt-1 lg:hidden">
                        <summary className="cursor-pointer text-[10px] font-semibold text-navy">View details</summary>
                        <span className="mt-1 block min-w-44 whitespace-normal font-sans font-normal text-foreground">{a.agency_name}<br />{a.contact_person}<br />{a.email}<br />{a.country_code} {a.cell_number}<br />{a.city}</span>
                      </details>
                    </td>
                    <td className="px-3 py-3 font-semibold text-navy">
                      {editing
                        ? <input className={inputCls} value={draft.agency_name ?? ""} onChange={(e) => setDraft({ ...draft, agency_name: e.target.value })} />
                        : a.agency_name}
                    </td>
                    <td className="px-3 py-3">
                      {editing
                        ? <input className={inputCls} value={draft.contact_person ?? ""} onChange={(e) => setDraft({ ...draft, contact_person: e.target.value })} />
                        : a.contact_person}
                    </td>

                    <td className="px-3 py-3">
                      <a href={`mailto:${a.email}`} className="text-navy hover:underline">{a.email}</a>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {editing ? (
                        <div className="flex gap-1">
                          <input className="w-16 rounded border border-navy/20 bg-white px-2 py-1 text-xs" value={draft.country_code ?? ""} onChange={(e) => setDraft({ ...draft, country_code: e.target.value })} />
                          <input className={inputCls} value={draft.cell_number ?? ""} onChange={(e) => setDraft({ ...draft, cell_number: e.target.value })} />
                        </div>
                      ) : `${a.country_code} ${a.cell_number}`}
                    </td>
                    <td className="px-3 py-3">
                      {editing
                        ? <input className={inputCls} value={draft.city ?? ""} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
                        : a.city}
                    </td>

                    <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateShort(a.created_at)}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        a.status === "approved" ? "bg-success-soft text-success"
                          : a.status === "rejected" ? "bg-error-soft text-error"
                          : "bg-warning-soft text-warning"
                      }`}>{a.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap">
                        {a.status !== "approved" && (
                          <button
                            disabled={mut.isPending}
                            title="Allow agent to sign in"
                            onClick={() => mut.mutate({ user_id: a.user_id, status: "approved" })}
                            className="rounded-md bg-success px-2.5 py-1 text-xs font-semibold text-white hover:bg-success-strong disabled:opacity-50"
                          >✓ Approve</button>
                        )}
                        {a.status !== "rejected" && (
                          <button
                            disabled={mut.isPending}
                            title="Block agent access"
                            onClick={() => mut.mutate({ user_id: a.user_id, status: "rejected" })}
                            className="rounded-md bg-error px-2.5 py-1 text-xs font-semibold text-white hover:bg-error-strong disabled:opacity-50"
                          >✕ Reject</button>
                        )}
                        {a.status !== "pending" && (
                          <button
                            disabled={mut.isPending}
                            title="Move back to pending for review"
                            onClick={() => mut.mutate({ user_id: a.user_id, status: "pending" })}
                            className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-navy hover:bg-secondary disabled:opacity-50"
                          >Set to Pending</button>
                        )}
                        {editing ? (
                          <>
                            <button
                              disabled={saveMut.isPending}
                              onClick={() => saveMut.mutate({ ...draft, user_id: a.user_id } as any)}
                              className="rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-white hover:bg-navy/90 disabled:opacity-50"
                            >Save</button>
                            <button onClick={() => setEditId(null)}
                              className="rounded-md border border-navy/20 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-secondary">Cancel</button>
                          </>
                        ) : (
                          <button
                            onClick={() => { setEditId(a.user_id); setDraft({ ...a }); }}
                            className="rounded-md border border-navy/25 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-secondary"
                          >✎ Edit</button>
                        )}
                        <button
                          type="button"
                          onClick={() => { setPasswordAgent(a); setNewPassword(""); setConfirmPassword(""); }}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          title="Set a new password without using forgot password"
                        >
                          <KeyRound className="h-3 w-3" /> Change Password
                        </button>
                        <button
                          disabled={deleteMut.isPending}
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete ${a.agency_name}? This will permanently remove their account and all associated data.`)) {
                              deleteMut.mutate(a.user_id);
                            }
                          }}
                          className="rounded-md bg-error-soft px-2.5 py-1 text-xs font-semibold text-error border border-error hover:bg-error-strong-soft disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })

              )}
            </tbody>
          </table>
        </div>
        {rows.length > 0 && (
          <div className="flex items-center justify-center py-3">
            <SimplePager
              page={agentsSafePage}
              totalPages={agentsTotalPages}
              onPrev={() => setAgentsPage((p) => Math.max(1, p - 1))}
              onNext={() => setAgentsPage((p) => Math.min(agentsTotalPages, p + 1))}
            />
          </div>
        )}

        <p className="mt-3 text-xs text-muted-foreground">
          You'll also receive an email with one-click Approve/Reject links whenever a new agency registers.
        </p>
      </main>

    </div>
  );
}

