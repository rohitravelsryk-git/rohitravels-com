import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { submitQuery } from "@/lib/queries.functions";
import { listServices } from "@/lib/fares.functions";
import {
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Facebook,
  Instagram,
  Users,
  Radio,
  Paperclip,
  X,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Clock,
} from "lucide-react";

const PHONE_DISPLAY = "0305 6622988";
const PHONE_TEL = "+923056622988";
const WA_PHONE = "923056622988";
const WA_LINK = `https://wa.me/${WA_PHONE}`;
const LANDLINE_DISPLAY = "068 5871647";
const LANDLINE_TEL = "+92685871647";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_BYTES = 8 * 1024 * 1024;

const contactSearchSchema = z.object({ service: z.string().optional() });

export const Route = createFileRoute("/contact-us")({
  validateSearch: contactSearchSchema,
  head: () => ({
    meta: [
      { title: "Contact Us — Rohi International Travels" },
      {
        name: "description",
        content:
          "Get in touch with Rohi International Travels — call, WhatsApp, email or visit us in Rahim Yar Khan. Send a query and we reply fast, every day.",
      },
      { property: "og:title", content: "Contact Us — Rohi International Travels" },
      {
        property: "og:description",
        content: "Reach Rohi International Travels by phone, WhatsApp, email or in person — or send a query directly.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/contact-us" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/contact-us" }],
  }),
  component: ContactUsPage,
});

function toWaNumber(phone: string) {
  const raw = phone.replace(/[^\d]/g, "");
  if (raw.startsWith("92")) return raw;
  if (raw.startsWith("0")) return "92" + raw.slice(1);
  return raw;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result ?? "");
      const idx = s.indexOf(",");
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function ContactUsPage() {
  const submit = useServerFn(submitQuery);
  const { service: preselected } = Route.useSearch();
  const { data: services, isError: servicesFailed } = useQuery({ queryKey: ["services"], queryFn: () => listServices() });
  // An unreadable service list must not leave the enquiry form with no options at
  // all — customers would be unable to send a query.
  const serviceOptions = services?.length ? services : [{ id: "general", label: "General enquiry", sort_order: 0 }];

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState(preselected ?? "");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; message?: string }>({});
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [userSelectedService, setUserSelectedService] = useState(false);

  useEffect(() => {
    if (preselected) {
      setService(preselected);
      setUserSelectedService(true);
      return;
    }
    if (userSelectedService) return;
    if (services?.length) {
      // Keep the sent value equal to what the dropdown shows.
      if (!services.some((s) => s.label === service)) setService(services[0].label);
    } else if (servicesFailed && !service) {
      setService(serviceOptions[0].label);
    }
  }, [service, preselected, services, servicesFailed, serviceOptions, userSelectedService]);

  function onPickFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    const merged = [...files];
    let err: string | null = null;
    for (const f of incoming) {
      if (merged.length >= 2) { err = "You can upload up to 2 files."; break; }
      if (!ALLOWED_TYPES.includes(f.type)) { err = `${f.name}: only JPG, PNG or PDF are allowed.`; continue; }
      if (f.size > MAX_BYTES) { err = `${f.name}: exceeds 8 MB.`; continue; }
      merged.push(f);
    }
    setFileError(err);
    setFiles(merged);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string; message?: string } = {};
    if (!name.trim()) nextErrors.name = "Please fill in your name.";
    if (!phone.trim()) nextErrors.phone = "Please fill in your phone / WhatsApp number.";
    if (!message.trim()) nextErrors.message = "Please fill in your message.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitError(null);
    setBusy(true);
    try {
      const attachments = await Promise.all(
        files.map(async (f) => ({ name: f.name, mime: f.type as "image/jpeg" | "image/png" | "application/pdf", base64: await fileToBase64(f) })),
      );
      const res = await submit({
        data: {
          user_type: "customer",
          name,
          phone,
          email: "",
          service: service || "General Inquiry",
          message,
          attachments,
        },
      });
      if (res.ok !== true) {
        throw new Error(res.error ?? "Too many inquiries. Please wait and try again.");
      }
      const qNum = res.seq ? String(res.seq).padStart(2, "0") : "—";

      const adminMsg =
        `NEW INQUIRY : ${qNum}\n\n` +
        `ROHI INTERNATIONAL TRAVELS\n\n` +
        `Passenger Name: ${name}\n\n` +
        `WhatsApp: ${phone}\n\n` +
        `Service: ${service || "General Inquiry"}\n\n` +
        `Message:\n\n${message}` +
        (attachments.length ? `\n\nAttachments: ${attachments.length} file(s) uploaded` : "");
      window.open(`https://wa.me/${WA_PHONE}?text=${encodeURIComponent(adminMsg)}`, "_blank", "noopener,noreferrer");

      const customerWa = toWaNumber(phone);
      if (customerWa.length >= 10) {
        const customerMsg =
          `Welcome to ROHI INTERNATIONAL TRAVELS\n\n` +
          `Inquiry # ${qNum}\n\n` +
          `Dear ${name},\n\n` +
          `Thanks for contacting us.\n\n` +
          `Service: ${service || "General Inquiry"}\n\n` +
          `Message:\n${message}\n\n` +
          `Replying you soon. Please wait…`;
        setTimeout(
          () => window.open(`https://wa.me/${customerWa}?text=${encodeURIComponent(customerMsg)}`, "_blank", "noopener,noreferrer"),
          400,
        );
      }

      setDone(true);
      setName(""); setPhone(""); setMessage(""); setFiles([]);
    } catch (err: any) {
      setSubmitError(err.message ?? "Failed to send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const socials = [
    { href: "https://www.facebook.com/rohitravelsryk", label: "Facebook", icon: <Facebook className="h-4 w-4" /> },
    { href: "https://www.instagram.com/rohitravels/", label: "Instagram", icon: <Instagram className="h-4 w-4" /> },
    { href: "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA", label: "Join WhatsApp Community", icon: <Users className="h-4 w-4" /> },
    { href: "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f", label: "Follow WhatsApp Channel", icon: <Radio className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F4EFEA] font-sans text-[#141413] animate-premium-fade">
      {/* Breadcrumb */}
      <div className="border-b border-black/10">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-4 text-[13px] text-black/55 md:px-6">
          <Link to="/" className="transition hover:text-black">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-black">Contact us</span>
        </nav>
      </div>

      {/* Hero — big headline left, intro + actions right */}
      <section className="border-b border-black/10">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:gap-16 md:px-6 md:py-24">
          <h1 className="text-[44px] font-normal leading-[1.05] tracking-[-0.035em] md:text-[64px] lg:text-[72px]">
            Let's plan your <br className="hidden md:block" />next journey.
          </h1>
          <div className="flex flex-col justify-center">
            <p className="text-[17px] leading-[1.6] text-black/75 md:text-[19px]">
              Questions about group fares, visas, Umrah packages or anything else? Call, WhatsApp, email,
              visit our office in Rahim Yar Khan, or send a query below. We reply fast, every day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={WA_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-3 rounded-[4px] bg-[#141413] px-5 py-3.5 text-[14px] font-medium text-white transition hover:bg-black"
              >
                WhatsApp us <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </a>
              <a
                href={`tel:${PHONE_TEL}`}
                className="inline-flex items-center gap-3 rounded-[4px] border border-black/80 px-5 py-3.5 text-[14px] font-medium text-black transition hover:bg-black hover:text-white"
              >
                <Phone className="h-4 w-4" /> {PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section intro */}
      <section className="mx-auto max-w-7xl px-4 pt-14 md:px-6 md:pt-20">
        <div className="grid gap-6 md:grid-cols-2 md:gap-16">
          <h2 className="text-[30px] font-normal leading-[1.15] tracking-[-0.025em] md:text-[40px]">Send us a query</h2>
          <p className="text-[16px] leading-[1.6] text-black/70 md:text-[17px]">
            Fill in the form and we'll reply on WhatsApp as soon as possible. Prefer to talk? Every way to reach us
            is listed alongside.
          </p>
        </div>
      </section>

      {/* Panels */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 md:px-6 md:pb-28">
        <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          {/* Query form panel */}
          <div>
            <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Enquiry form</div>
            <div className="bg-white p-6 md:p-10">
              {done && (
                <div className="mb-6 flex items-start gap-3 border-l-4 border-success bg-success-soft p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" />
                  <div className="text-sm">
                    <p className="font-bold text-success">Query submitted!</p>
                    <p className="text-success">Thanks for contacting ROHI INTERNATIONAL TRAVELS. Replying you as soon as possible.</p>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="mb-6 flex items-start gap-3 border-l-4 border-error bg-error-soft p-4">
                  <AlertCircle className="mt-0.5 h-5 w-5 text-error" />
                  <div className="text-sm">
                    <p className="font-bold text-error">Couldn't send your query</p>
                    <p className="text-error">{submitError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={onSubmit} noValidate className="space-y-7">
                <div className="grid gap-7 md:grid-cols-2">
                  <Field
                    label="Full name *"
                    value={name}
                    onChange={(v) => { setName(v); if (errors.name) setErrors((e) => ({ ...e, name: undefined })); }}
                    placeholder="Your name"
                    error={errors.name}
                  />
                  <Field
                    label="Phone / WhatsApp *"
                    value={phone}
                    onChange={(v) => { setPhone(v); if (errors.phone) setErrors((e) => ({ ...e, phone: undefined })); }}
                    placeholder="+92 300 1234567"
                    error={errors.phone}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-black/60">
                    Service / product
                  </label>
                  <select
                    value={service}
                    onChange={(e) => { setService(e.target.value); setUserSelectedService(true); }}
                    className="w-full rounded-none border-0 border-b border-black/25 bg-transparent px-0 py-2.5 text-[16px] text-black outline-none transition focus:border-black"
                  >
                    {serviceOptions.map((s) => (
                      <option key={s.id} value={s.label}>{s.label}</option>
                    ))}
                  </select>
                  {servicesFailed && (
                    <p className="mt-2 text-xs text-black/55">
                      The full service list could not be loaded right now. Choose General enquiry and describe
                      what you need — your message still reaches us.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-black/60">
                    Your message *
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => { setMessage(e.target.value); if (errors.message) setErrors((er) => ({ ...er, message: undefined })); }}
                    rows={5}
                    placeholder="How can we help you?"
                    dir="ltr"
                    className={`w-full resize-none rounded-none border bg-[#FAF9F5] px-4 py-3 text-[16px] text-black outline-none transition placeholder:text-black/35 focus:border-black ${errors.message ? "border-error" : "border-black/15"}`}
                  />
                  {errors.message && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5" /> {errors.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-black/60">
                    Files <span className="font-normal normal-case tracking-normal text-black/45">(optional — up to 2, JPG / PNG / PDF, max 8 MB each)</span>
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-black/25 bg-[#FAF9F5] px-3 py-4 text-sm text-black/65 transition hover:border-black hover:text-black">
                    <Paperclip className="h-4 w-4" />
                    {files.length >= 2 ? "Maximum 2 files selected" : "Click to attach files"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      multiple
                      className="hidden"
                      disabled={files.length >= 2}
                      onChange={(e) => { onPickFiles(e.target.files); e.target.value = ""; }}
                    />
                  </label>
                  {fileError && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5" /> {fileError}
                    </p>
                  )}
                  {files.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {files.map((f, i) => (
                        <li key={i} className="flex items-center justify-between border border-black/10 bg-white px-3 py-2 text-xs">
                          <span className="truncate text-black">{f.name} <span className="text-black/45">({Math.round(f.size / 1024)} KB)</span></span>
                          <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="text-black/45 hover:text-destructive">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="group inline-flex w-full items-center justify-between gap-2 rounded-[4px] bg-[#141413] px-6 py-4 text-[15px] font-medium text-white transition hover:bg-black disabled:opacity-60 md:w-auto md:min-w-[240px]"
                >
                  <span className="inline-flex items-center gap-2"><Send className="h-4 w-4" /> {busy ? "Sending…" : "Send query"}</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Right column: contact list + visit */}
          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Reach us directly</div>
              <div className="bg-white px-6 py-2 md:px-8">
                <ContactRow icon={<MessageCircle className="h-4 w-4" />} label="WhatsApp" value={PHONE_DISPLAY} href={WA_LINK} external />
                <ContactRow icon={<Phone className="h-4 w-4" />} label="Call us" value={PHONE_DISPLAY} href={`tel:${PHONE_TEL}`} />
                <ContactRow icon={<Phone className="h-4 w-4" />} label="Landline" value={LANDLINE_DISPLAY} href={`tel:${LANDLINE_TEL}`} />
                <ContactRow icon={<Mail className="h-4 w-4" />} label="Email" value="rohitravels@gmail.com" href="mailto:rohitravels@gmail.com" />
              </div>
            </div>

            <div>
              <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Visit us</div>
              <div className="bg-white">
                <iframe
                  title="Rohi International Travels — Google Maps"
                  src="https://www.google.com/maps?q=Rohi+International+Travels,+Rahim+Yar+Khan&output=embed"
                  width="100%"
                  height="220"
                  style={{ border: 0, display: "block" }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
                <a
                  href="https://www.google.com/maps/place/Rohi+International+Travels/@28.4225455,70.3078476,17z"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 px-6 py-5 transition hover:bg-[#FAF9F5] md:px-8"
                >
                  <span className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E2553C]" />
                    <span>
                      <span className="block text-[16px] font-medium">Rahim Yar Khan, Pakistan</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-black/55"><Clock className="h-3.5 w-3.5" /> We reply every day</span>
                    </span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            <div>
              <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Our socials</div>
              <div className="flex items-center gap-2">
                {socials.map((s) => (
                  <a
                    key={s.href}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    title={s.label}
                    className="flex h-10 w-10 items-center justify-center bg-[#141413] text-white transition hover:bg-[#E2553C]"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactRow({
  icon, label, value, href, external,
}: {
  icon: React.ReactNode; label: string; value: string; href: string; external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex items-center justify-between gap-4 border-b border-black/10 py-5 last:border-b-0"
    >
      <span className="flex min-w-0 items-center gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#F4EFEA] text-black transition group-hover:bg-[#141413] group-hover:text-white">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-black/50">{label}</span>
          <span className="block truncate text-[17px] font-medium text-black">{value}</span>
        </span>
      </span>
      <ArrowUpRight className="h-5 w-5 shrink-0 text-black/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-black" />
    </a>
  );
}

function Field({
  label, value, onChange, placeholder, error,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-black/60">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        dir="ltr"
        className={`w-full rounded-none border-0 border-b bg-transparent px-0 py-2.5 text-[16px] text-black outline-none transition placeholder:text-black/35 focus:border-black ${error ? "border-error" : "border-black/25"}`}
      />
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-error">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}
