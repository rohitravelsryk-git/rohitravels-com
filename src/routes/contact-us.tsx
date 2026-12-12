import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { z } from "zod";
import {
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Send,
  Facebook,
  Instagram,
  Users,
  Radio,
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

const contactSearchSchema = z.object({ service: z.string().optional() });

export const Route = createFileRoute("/contact-us")({
  validateSearch: contactSearchSchema,
  // Old links like /contact-us?service=Umrah were for the query form, which now
  // has its own page — send them there with the service still selected.
  beforeLoad: ({ search }) => {
    if (search.service) throw redirect({ to: "/inquiry", search: { service: search.service } });
  },
  head: () => ({
    meta: [
      { title: "Contact Us — Rohi International Travels" },
      {
        name: "description",
        content:
          "Get in touch with Rohi International Travels — call, WhatsApp, email or visit us in Rahim Yar Khan. We reply fast, every day.",
      },
      { property: "og:title", content: "Contact Us — Rohi International Travels" },
      {
        property: "og:description",
        content: "Reach Rohi International Travels by phone, WhatsApp, email or in person.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/contact-us" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/contact-us" }],
  }),
  component: ContactUsPage,
});

function ContactUsPage() {
  const socials = [
    { href: "https://www.facebook.com/rohitravelsryk", label: "Facebook", icon: <Facebook className="h-4 w-4" /> },
    { href: "https://www.instagram.com/rohitravels/", label: "Instagram", icon: <Instagram className="h-4 w-4" /> },
    { href: "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA", label: "Join WhatsApp Community", icon: <Users className="h-4 w-4" /> },
    { href: "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f", label: "Follow WhatsApp Channel", icon: <Radio className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-white font-sans text-[#171717] animate-premium-fade">
      {/* Breadcrumb */}
      <div className="border-b border-black/10">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-4 text-[13px] text-black/55 md:px-6">
          <Link to="/" className="transition hover:text-black">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-black">Contact us</span>
        </nav>
      </div>

      {/* Hero */}
      <section className="border-b border-black/10">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:gap-16 md:px-6 md:py-24">
          <h1 className="text-[44px] font-normal leading-[1.05] tracking-[-0.035em] md:text-[64px] lg:text-[72px]">
            Talk to <br className="hidden md:block" /><span className="text-[#E2553C]">our team.</span>
          </h1>
          <div className="flex flex-col justify-center">
            <p className="text-[17px] leading-[1.6] text-black/75 md:text-[19px]">
              Call, WhatsApp, email or visit our office in Rahim Yar Khan. Want to write it down instead? Send us a
              query and we'll reply on WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={WA_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-3 rounded-md bg-[#25D366] px-5 py-3 text-[14px] font-semibold text-[#063B25] transition-colors hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#128C4A] focus-visible:ring-offset-2"
              >
                WhatsApp us <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </a>
              <a
                href={`tel:${PHONE_TEL}`}
                className="inline-flex min-h-11 items-center gap-3 rounded-md border border-black/20 px-5 py-3 text-[14px] font-semibold text-[#171717] transition-colors hover:border-black hover:bg-black hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2"
              >
                <Phone className="h-4 w-4" /> {PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Ways to reach us */}
      <section className="mx-auto max-w-7xl px-4 pt-14 md:px-6 md:pt-20">
        <h2 className="text-[30px] font-normal leading-[1.15] tracking-[-0.025em] md:text-[40px]">Ways to reach us</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <ReachCard icon={<MessageCircle className="h-5 w-5" />} label="WhatsApp" value={PHONE_DISPLAY} note="Fastest reply" href={WA_LINK} external />
          <ReachCard icon={<Phone className="h-5 w-5" />} label="Mobile" value={PHONE_DISPLAY} note="Call our team" href={`tel:${PHONE_TEL}`} />
          <ReachCard icon={<Phone className="h-5 w-5" />} label="Landline" value={LANDLINE_DISPLAY} note="Office line" href={`tel:${LANDLINE_TEL}`} />
          <ReachCard icon={<Mail className="h-5 w-5" />} label="Email" value="rohitravels@gmail.com" note="For documents" href="mailto:rohitravels@gmail.com" />
        </div>
      </section>

      {/* Send your query — link to its own page */}
      <section className="mx-auto max-w-7xl px-4 pt-5 md:px-6">
        <Link
          to="/inquiry"
          className="group flex flex-col gap-6 rounded-2xl border border-[#E2553C]/20 bg-[#FCEDEC] p-7 text-[#171717] transition-colors hover:bg-[#F9E3DF] sm:p-8 md:flex-row md:items-center md:justify-between md:p-10"
        >
          <div className="flex items-start gap-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#E2553C] text-white">
              <Send className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[26px] font-normal leading-tight tracking-[-0.02em] md:text-[32px]">Send your query</div>
              <p className="mt-2 max-w-xl text-[15px] leading-[1.6] text-black/65">
                Group fares, visas, Umrah or hotels — fill in a short form, attach files if needed, and we reply on
                WhatsApp.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-3 self-start rounded-md bg-[#C94B35] px-6 py-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#A83B2B] md:self-auto">
            Open query form <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      {/* Visit + socials */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 md:px-6 md:pb-28 md:pt-20">
        <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div>
            <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Visit us</div>
            <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_6px_24px_rgba(0,0,0,0.05)]">
              <iframe
                title="Rohi International Travels — Google Maps"
                src="https://www.google.com/maps?q=Rohi+International+Travels,+Rahim+Yar+Khan&output=embed"
                width="100%"
                height="320"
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
                <span className="inline-flex items-center gap-1.5 text-[14px] font-medium">
                  Get directions <ArrowUpRight className="h-5 w-5 shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </a>
            </div>
          </div>

          <div>
            <div className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-black/70">Follow us</div>
            <div className="rounded-2xl border border-black/10 bg-white px-6 py-2 shadow-[0_6px_24px_rgba(0,0,0,0.04)] md:px-8">
              {socials.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 border-b border-black/10 py-5 last:border-b-0"
                >
                  <span className="flex items-center gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#141413] text-white transition group-hover:bg-[#E2553C]">
                      {s.icon}
                    </span>
                    <span className="text-[16px] font-medium">{s.label}</span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-black/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-black" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ReachCard({
  icon, label, value, note, href, external,
}: {
  icon: React.ReactNode; label: string; value: string; note: string; href: string; external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex min-h-[190px] flex-col justify-between rounded-xl border border-black/10 bg-white p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#E2553C]/45 hover:shadow-[0_12px_30px_-18px_rgba(20,20,19,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center bg-[#FCEDEC] text-[#B83D2B] transition-colors group-hover:bg-[#E2553C] group-hover:text-white">
          {icon}
        </span>
        <ArrowUpRight className="h-5 w-5 text-black/35 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-black" />
      </div>
      <div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-black/50">{label}</div>
        <div className="mt-1 break-words text-[19px] font-medium leading-snug text-black">{value}</div>
        <div className="mt-1 text-[13px] text-black/55">{note}</div>
      </div>
    </a>
  );
}
