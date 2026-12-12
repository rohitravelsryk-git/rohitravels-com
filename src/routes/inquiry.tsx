import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { submitQuery } from "@/lib/queries.functions";
import { listServices } from "@/lib/fares.functions";
import { serviceImageFor } from "./index";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Paperclip,
  X,
  ArrowRight,
  ChevronRight,
} from "lucide-react";

const WA_PHONE = "923056622988";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_BYTES = 8 * 1024 * 1024;

// Send Your Query — its own page so customers who want to write to us land
// straight on the form. Contact details live on /contact-us.
const inquirySearchSchema = z.object({ service: z.string().optional() });

export const Route = createFileRoute("/inquiry")({
  validateSearch: inquirySearchSchema,
  head: () => ({
    meta: [
      { title: "Send Your Query — Rohi International Travels" },
      {
        name: "description",
        content:
          "Send a travel query to Rohi International Travels — group fares, visas, Umrah, hotels and more. We reply on WhatsApp fast, every day.",
      },
      { property: "og:title", content: "Send Your Query — Rohi International Travels" },
      { property: "og:description", content: "Tell us what you need and we reply on WhatsApp as soon as possible." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/inquiry" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/inquiry" }],
  }),
  component: SendQueryPage,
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

function SendQueryPage() {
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

  const selectedService = serviceOptions.find((s) => s.label === service) ?? (service ? { label: service } : null);
  const selectedImage = selectedService
    ? (selectedService as { photo_url?: string | null }).photo_url || serviceImageFor(selectedService.label)
    : "";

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

  return (
    <div className="min-h-screen bg-white font-sans text-[#171717] animate-premium-fade">
      {/* Breadcrumb */}
      <div className="border-b border-black/10">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-4 text-[13px] text-black/55 md:px-6">
          <Link to="/" className="transition hover:text-black">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link to="/contact-us" className="transition hover:text-black">Contact us</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-black">Send your query</span>
        </nav>
      </div>

      {/* Header */}
      <section className="border-b border-black/10">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-2 md:gap-16 md:px-6 md:py-20">
          <div>
            <div className="mb-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#E2553C]">Step 1 of 1 · Takes 1 minute</div>
            <h1 className="text-[40px] font-normal leading-[1.05] tracking-[-0.035em] md:text-[60px]">Send your query.</h1>
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-[17px] leading-[1.6] text-black/75 md:text-[18px]">
              Tell us what you need — group fare, visa, Umrah, hotel or anything else. We reply on WhatsApp as soon as
              possible, every day.
            </p>
            <ol className="mt-6 grid gap-3 text-[14px] text-black/70 sm:grid-cols-3">
              <li className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C94B35] text-[12px] font-semibold text-white">1</span> Fill in the form</li>
              <li className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C94B35] text-[12px] font-semibold text-white">2</span> WhatsApp opens with your query</li>
              <li className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C94B35] text-[12px] font-semibold text-white">3</span> Our team replies to you</li>
            </ol>
          </div>
        </div>
      </section>

      {/* Panels */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 md:px-6 md:pb-28">
        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          {/* Query form panel */}
          <div>
            <div className="mb-3 text-[13px] font-semibold tracking-[0.01em] text-black/70">Enquiry form</div>
            <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.045)] sm:p-7 md:p-10">
              {done && (
                <div role="status" aria-live="polite" className="mb-6 flex items-start gap-3 border-l-4 border-success bg-success-soft p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" />
                  <div className="text-sm">
                    <p className="font-bold text-success">Query submitted!</p>
                    <p className="text-success">Thanks for contacting ROHI INTERNATIONAL TRAVELS. Replying you as soon as possible.</p>
                  </div>
                </div>
              )}

              {submitError && (
                <div role="alert" className="mb-6 flex items-start gap-3 border-l-4 border-error bg-error-soft p-4">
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
                  <label htmlFor="inquiry-service" className="mb-2 block text-[13px] font-semibold tracking-[0.01em] text-black/70">
                    Service / product
                  </label>
                  <select
                    id="inquiry-service"
                    value={service}
                    onChange={(e) => { setService(e.target.value); setUserSelectedService(true); }}
                    className="w-full rounded-none border-0 border-b border-black/25 bg-transparent px-0 py-2.5 text-[16px] text-black outline-none transition focus:border-[#C94B35]"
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
                  <label htmlFor="inquiry-message" className="mb-2 block text-[13px] font-semibold tracking-[0.01em] text-black/70">
                    Your message *
                  </label>
                  <textarea
                    id="inquiry-message"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? "inquiry-message-error" : undefined}
                    value={message}
                    onChange={(e) => { setMessage(e.target.value); if (errors.message) setErrors((er) => ({ ...er, message: undefined })); }}
                    rows={5}
                    placeholder="How can we help you?"
                    dir="ltr"
                    className={`w-full resize-none rounded-none border bg-white px-4 py-3 text-[16px] text-black outline-none transition placeholder:text-black/35 focus:border-[#C94B35] ${errors.message ? "border-error" : "border-black/15"}`}
                  />
                  {errors.message && (
                    <p id="inquiry-message-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-error">
                      <AlertCircle className="h-3.5 w-3.5" /> {errors.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-[13px] font-semibold tracking-[0.01em] text-black/70">
                    Files <span className="font-normal normal-case tracking-normal text-black/45">(optional — up to 2, JPG / PNG / PDF, max 8 MB each)</span>
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-black/25 bg-white px-3 py-4 text-sm text-black/65 transition hover:border-[#C94B35] hover:text-[#A83B2B] focus-within:ring-2 focus-within:ring-[#C94B35] focus-within:ring-offset-2">
                    <Paperclip className="h-4 w-4" />
                    {files.length >= 2 ? "Maximum 2 files selected" : "Click to attach files"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      multiple
                      className="sr-only"
                      aria-label="Attach JPG, PNG or PDF files"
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
                  className="group inline-flex w-full items-center justify-between gap-2 rounded-[4px] bg-[#C94B35] px-6 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#A83B2B] disabled:cursor-not-allowed disabled:opacity-60 md:w-auto md:min-w-[240px]"
                >
                  <span className="inline-flex items-center gap-2"><Send className="h-4 w-4" /> {busy ? "Sending…" : "Send query"}</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Side help */}
          <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl bg-[#171717] p-6 text-white md:p-8">
              <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/60">Tips for a fast reply</div>
              <ul className="mt-4 space-y-3 text-[14px] leading-[1.5] text-white/85">
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E2553C]" /> Mention route and travel date</li>
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E2553C]" /> Add number of passengers</li>
                <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E2553C]" /> Attach passport or visa copy if needed</li>
              </ul>
            </div>

            {selectedService && (
              <div key={selectedService.label} className="animate-premium-fade overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_6px_24px_rgba(0,0,0,0.045)]">
                <div className="aspect-[4/3] overflow-hidden bg-[#F3EFE4]">
                  <img
                    src={selectedImage}
                    alt={`Travel service: ${selectedService.label}`}
                    loading="lazy"
                    decoding="async"
                    width={800}
                    height={600}
                    onError={(e) => {
                      const el = e.currentTarget;
                      const fallback = serviceImageFor("");
                      if (el.src !== fallback) el.src = fallback;
                    }}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="px-6 py-4 md:px-8">
                  <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-black/50">Your selected service</div>
                  <div className="mt-1 text-[18px] font-medium leading-snug text-black">{selectedService.label}</div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

function Field({
  label, value, onChange, placeholder, error,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string;
}) {
  const fieldId = `inquiry-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-[13px] font-semibold tracking-[0.01em] text-black/70">
        {label}
      </label>
      <input
        id={fieldId}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        dir="ltr"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={`w-full rounded-none border-0 border-b bg-transparent px-0 py-2.5 text-[16px] text-black outline-none transition placeholder:text-black/35 focus:border-[#C94B35] ${error ? "border-error" : "border-black/25"}`}
      />
      {error && (
        <p id={`${fieldId}-error`} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-error">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}
