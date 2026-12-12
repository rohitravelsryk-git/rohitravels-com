import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { registerAgent } from "@/lib/agent-auth.functions";

export const Route = createFileRoute("/agent/register")({
  // Keep this page server-rendered so link-preview crawlers receive its metadata in the initial HTML.
  head: () => ({
    meta: [
      { title: "ROHI INTERNATIONAL TRAVELS | Agent Registration" },
      { name: "description", content: "Register as a ROHI International Travels travel agent." },
      { property: "og:title", content: "ROHI INTERNATIONAL TRAVELS | Agent Registration" },
      { property: "og:description", content: "Register as a ROHI International Travels travel agent." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/agent/register" },
      { property: "og:image", content: "https://rohitravels.com/assets/rohi-agent-preview.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "ROHI International Travels Agent Registration" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "ROHI INTERNATIONAL TRAVELS | Agent Registration" },
      { name: "twitter:description", content: "Register as a ROHI International Travels travel agent." },
      { name: "twitter:image", content: "https://rohitravels.com/assets/rohi-agent-preview.jpg" },
    ],
  }),
  component: RegisterPage,
});

const COUNTRY_CODES = [
  { code: "+92", label: "🇵🇰 +92" },
  { code: "+971", label: "🇦🇪 +971" },
  { code: "+966", label: "🇸🇦 +966" },
  { code: "+968", label: "🇴🇲 +968" },
  { code: "+973", label: "🇧🇭 +973" },
  { code: "+974", label: "🇶🇦 +974" },
  { code: "+965", label: "🇰🇼 +965" },
];

function RegisterPage() {
  const navigate = useNavigate();
  const register = useServerFn(registerAgent);
  const [form, setForm] = useState({
    agency_name: "",
    email: "",
    contact_person: "",
    city: "",
    country_code: "+92",
    cell_number: "",
    office_address: "",
    password: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<{ user_code: string; agency_name: string; email: string } | null>(null);

  function upd<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);

    try {
      const res = await register({
        data: {
          agency_name: form.agency_name,
          email: form.email,
          password: form.password,
          contact_person: form.contact_person,
          city: form.city,
          country_code: form.country_code,
          cell_number: form.cell_number,
          office_address: form.office_address,
        },
      });
      setBusy(false);
      if (res.ok !== true) {
        setErr(res.error ?? "Registration could not be completed. Please try again later.");
        return;
      }
      setOk({
        user_code: res.user_code,
        agency_name: res.agency_name,
        email: res.email,
      });
    } catch (e: unknown) {
      setBusy(false);
      setErr(e instanceof Error ? e.message : "Registration failed");
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F7F7] px-4 py-8 sm:py-12 animate-premium-fade">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-end">
          <Link to="/agent/login" className="rounded-md border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#171717] transition-colors hover:border-[#E2553C]/50 hover:text-[#B83D2B]">Already registered? Sign in →</Link>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-[0_16px_48px_rgba(0,0,0,0.08)] sm:p-8">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.25em] text-[#B83D2B]">Rohi Travels B2B</p>
          <h1 className="mt-2 text-center font-sans text-4xl font-bold text-foreground">Register Your Agency</h1>
          <div className="mx-auto mt-3 h-0.5 w-16 bg-[#C94B35]" />
          <p className="mt-2 text-center text-sm text-muted-foreground">Join Most trusted B2B travel network</p>

          <form onSubmit={submit} className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">

              <Field label="Agency Name" required value={form.agency_name} onChange={(v) => upd("agency_name", v)} placeholder="Agency Name" />
              <Field label="Email" required type="email" value={form.email} onChange={(v) => upd("email", v)} placeholder="Email" />
              <Field label="Contact Person" required value={form.contact_person} onChange={(v) => upd("contact_person", v)} placeholder="Contact Person Full Name" />
              <Field label="City" required value={form.city} onChange={(v) => upd("city", v)} placeholder="City Name" />


              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B83D2B]">Country Code *</label>
                <select
                  value={form.country_code}
                  onChange={(e) => upd("country_code", e.target.value)}
                  className="mt-2 w-full rounded-lg border border-black/15 bg-white px-4 py-3 text-foreground outline-none focus:border-[#C94B35]"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-[#000000] text-white">{c.label}</option>
                  ))}
                </select>
              </div>
              <Field label="Cell Number" required value={form.cell_number} onChange={(v) => upd("cell_number", v)} placeholder="3336688987" />

              <div className="md:col-span-2">
                <Field label="Office Address" required value={form.office_address} onChange={(v) => upd("office_address", v)} placeholder="Full Office Address" />
              </div>

              <div className="md:col-span-2">
                <Field label="Password (min 12 characters)" required type="password" value={form.password} onChange={(v) => upd("password", v)} placeholder="Use at least 12 characters" minLength={12} />
              </div>

              {err && <p className="md:col-span-2 rounded-md border border-error bg-error-soft px-3 py-2 text-sm font-semibold text-error" role="alert">{err}</p>}

              <button
                type="submit"
                disabled={busy}
                className="md:col-span-2 inline-flex h-10 w-full items-center justify-center rounded-md bg-[#E2553C] px-6 text-sm font-semibold normal-case tracking-normal text-white shadow-sm transition-colors duration-200 hover:bg-[#C94B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Registering…" : "Register Now →"}
              </button>
          </form>
        </div>
      </div>

      {ok && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E2553C]/30 bg-white shadow-2xl">
            <div className="bg-[#171717] px-8 py-7 text-center text-white">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#E2553C] text-3xl text-white font-bold">✓</div>
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#E2553C]">Rohi International Travels</p>
              <h2 className="mt-2 font-sans text-3xl font-bold">Registration Received</h2>
              <div className="mx-auto mt-3 h-0.5 w-14 bg-[#E2553C]" />
            </div>

            <div className="px-8 py-7">
              <p className="text-center text-sm leading-relaxed text-muted-foreground">
                Thank you, <span className="font-bold text-foreground">{ok.agency_name}</span>. Your application is
                now <span className="font-bold text-[#B83D2B]">pending admin approval</span>.
                A confirmation has been emailed to <span className="font-semibold text-foreground">{ok.email}</span>.
              </p>

              <div className="mt-6 rounded-xl border border-black/15 bg-card p-5 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#B83D2B]">Your Agency Code</p>
                <p className="mt-2 font-sans text-3xl font-black tracking-[0.2em] text-[#E2553C]">{ok.user_code}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">Keep this code for all correspondence with our team.</p>
              </div>

              <ol className="mt-6 space-y-2 text-[13px] text-muted-foreground">
                <li>1. Our team reviews your agency details.</li>
                <li>2. You receive an approval email with your sign-in link.</li>
                <li>3. Sign in to access live group fares &amp; bookings.</li>
              </ol>

              <div className="mt-7">
                <button
                  onClick={() => navigate({ to: "/agent/login" })}
                  className="w-full rounded-full bg-[#E2553C] px-6 py-3 text-sm font-black uppercase tracking-wider text-white shadow-md transition hover:bg-[#A83B2B]"
                >
                  Go to sign in →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );

}

function Field({
  label, value, onChange, placeholder, required, type = "text", minLength,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; required?: boolean; type?: string; minLength?: number;
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B83D2B]">{label}{required ? " *" : ""}</label>
      <input
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-2 min-h-11 w-full rounded-md border border-black/15 bg-white px-4 py-3 text-[#171717] placeholder:text-[#777777] outline-none transition focus:border-[#C94B35] focus:ring-2 focus:ring-[#C94B35]/15"
      />
    </div>
  );
}
