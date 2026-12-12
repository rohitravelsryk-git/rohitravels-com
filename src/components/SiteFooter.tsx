import { useRouter } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Facebook, Instagram, MessageCircle } from "lucide-react";

// Sabre-style footer using the sabre.com footer colours
// (background #E2553C, black text and divider lines).
// Every link and contact detail appears exactly once.
const INK = "#000000";
const SABRE_RED = "#E2553C";
const FONT = `"Hanken Grotesk", "Inter", ui-sans-serif, system-ui, sans-serif`;

const WA_LINK = "https://wa.me/923056622988";
const WA_CHANNEL = "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f";
const WA_COMMUNITY = "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA";
const MAPS = "https://www.google.com/maps/search/?api=1&query=Rohi+International+Travels+Rahim+Yar+Khan+Pakistan";
const REVIEWS = "https://g.page/r/CU1NtsPDbGPiEAE/review";

type FooterLink = { label: string; href: string; external?: boolean };

const linkCls =
  "group inline-flex min-h-11 w-fit items-center gap-1 text-[14px] leading-snug text-black transition-colors hover:text-black hover:underline underline-offset-4 decoration-1 focus-visible:outline-none focus-visible:underline";
const headCls = "mb-3 text-[13px] leading-[1.2] font-bold tracking-[0] text-[#000000] sm:text-[14px]";

function LinkGroup({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title}>
      <h3 className={headCls}>{title}</h3>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              target={l.external ? "_blank" : undefined}
              rel={l.external ? "noopener noreferrer" : undefined}
              className={linkCls}
            >
              {l.label}
              {l.external && <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const ROW_ONE: { title: string; links: FooterLink[] }[] = [
  {
    title: "Travel Services",
    links: [
      { label: "Group fares", href: "/#live-fares" },
      { label: "Umrah packages", href: "/our-services" },
      { label: "Visit visas", href: "/verify-visa" },
      { label: "Discount vouchers", href: "/discount-vouchers" },
    ],
  },
  {
    title: "Agent Portal",
    links: [
      { label: "Agent login", href: "/agent/login" },
      { label: "Become an agent", href: "/agent/register" },
      { label: "Calculators", href: "/calculators" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Trending destinations", href: "/#trending-destinations" },
      { label: "Airline partners", href: "/#airline-partners" },
      { label: "Latest updates", href: "/latest-updates" },
      { label: "Customer reviews", href: REVIEWS, external: true },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "WhatsApp channel", href: WA_CHANNEL, external: true },
      { label: "WhatsApp community", href: WA_COMMUNITY, external: true },
    ],
  },
];

const ROW_TWO: { title: string; links: FooterLink[] }[] = [
  {
    title: "Call us",
    links: [
      { label: "WhatsApp 0305 6622988", href: WA_LINK, external: true },
      { label: "Mobile 0300 9670463", href: "tel:+923009670463" },
      { label: "Landline 068 5871647", href: "tel:+92685871647" },
    ],
  },
  {
    title: "Email",
    links: [{ label: "rohitravels@gmail.com", href: "mailto:rohitravels@gmail.com" }],
  },
  {
    title: "Visit us",
    links: [{ label: "Rahim Yar Khan, Pakistan", href: MAPS, external: true }],
  },
];

const SOCIALS = [
  { label: "Facebook", href: "https://facebook.com/rohitravelsryk", icon: <Facebook className="h-4 w-4" /> },
  { label: "Instagram", href: "https://instagram.com/rohitravels/", icon: <Instagram className="h-4 w-4" /> },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@rohitravelsryk",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M19.6 6.3a5.6 5.6 0 0 1-3.3-1.1 5.6 5.6 0 0 1-2.2-3.7h-3.3v13.5a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V8.9a6 6 0 0 0-.8-.1 6 6 0 1 0 6 6V8.5a8.9 8.9 0 0 0 5.5 1.9V7.1z" />
      </svg>
    ),
  },
  { label: "WhatsApp", href: WA_LINK, icon: <MessageCircle className="h-4 w-4" /> },
];

export function SiteFooter() {
  const router = useRouter();
  const path = router.state.location.pathname;

  if (path === "/print-format" || path === "/testing" || path.startsWith("/admin") || path === "/agent/login" || (path.startsWith("/agent") && path !== "/agent/register")) return null;

  return (
    <footer className="closing print:hidden text-[#000000]" style={{ backgroundColor: SABRE_RED, fontFamily: FONT }}>
      <h2 className="sr-only">Rohi Travels contact and service links</h2>\n      <div className="wrap mx-auto grid max-w-[1440px] grid-cols-1 md:grid-cols-[minmax(240px,1fr)_3fr]">
        {/* Left rail: socials on top, brand at the bottom (Sabre layout) */}
        <aside className="flex flex-col justify-between gap-12 border-b border-black px-4 py-10 sm:px-6 md:border-b-0 md:border-r md:px-8 md:py-12">
          <div>
            <h3 className={headCls}>Our socials</h3>
            <div className="flex items-center gap-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-11 w-11 items-center justify-center rounded-md transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E2553C]"
                  style={{ backgroundColor: INK, color: SABRE_RED }}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
          <a href="/" aria-label="Rohi International Travels home" className="w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]">
            <img src="/favicon.png" alt="" width={512} height={454} loading="lazy" decoding="async" className="h-12 w-auto object-contain" />
            <span className="mt-3 block text-[22px] font-bold leading-tight tracking-[-0.02em]">Rohi International Travels</span>
            <span className="mt-1 block text-[12px] font-semibold uppercase tracking-[0.2em] text-black/80">Trusted since 1991</span>
          </a>
        </aside>

        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-black px-4 py-10 sm:px-6 md:px-8 md:py-12 lg:grid-cols-4">
            {ROW_ONE.map((g) => (
              <LinkGroup key={g.title} title={g.title} links={g.links} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-4 py-10 sm:px-6 md:px-8 md:py-12 lg:grid-cols-4">
            {ROW_TWO.map((g) => (
              <LinkGroup key={g.title} title={g.title} links={g.links} />
            ))}
            <div>
              <h3 className={headCls}>Plan a trip</h3>
              <a
                href="/contact-us"
                className="inline-flex h-11 items-center gap-3 rounded-md px-5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{ backgroundColor: INK }}
              >
                Get in touch <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-black px-4 py-5 text-[13px] text-black sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-8">
        <p>© 1991–{new Date().getFullYear()} Rohi International Travels. All rights reserved.</p>
        <p className="font-medium">www.rohitravels.com</p>
      </div>
    </footer>
  );
}
