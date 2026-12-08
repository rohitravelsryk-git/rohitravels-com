import { useRouter } from "@tanstack/react-router";
import { Facebook, Instagram, MapPin, MessageCircle, Phone, Radio, Star, Users } from "lucide-react";

const PHONE = "0305 6622988";
const WA_PHONE = "923056622988";
const WA_LINK = `https://wa.me/${WA_PHONE}`;
const WA2_DISPLAY = "0300 9670463";
const WA2_TEL = "+923009670463";
const LANDLINE_DISPLAY = "068 5871647";
const LANDLINE_TEL = "+92685871647";
const footerLink = "block w-fit text-[11px] leading-[1.55] text-black transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline";
const footerHeading = "mb-4 text-[12px] font-bold leading-tight text-black";

function openWhatsApp(text?: string) {
  const encoded = text ? `?text=${encodeURIComponent(text)}` : "";
  window.open(`${WA_LINK}${encoded}`, "_blank", "noopener,noreferrer");
}

function LinkGroup({ title, links }: { title: string; links: { label: string; href: string; external?: boolean }[] }) {
  return (
    <nav aria-label={title}>
      <h2 className={footerHeading}>{title}</h2>
      <ul className="space-y-[7px]">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} target={link.external ? "_blank" : undefined} rel={link.external ? "noopener noreferrer" : undefined} className={footerLink}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const router = useRouter();
  const path = router.state.location.pathname;

  if (path === "/print-format" || path === "/testing" || path.startsWith("/admin") || path === "/agent/login" || (path.startsWith("/agent") && path !== "/agent/register")) return null;

  return (
    <footer className="print:hidden bg-[#D94F40] text-black">
      <div className="grid grid-cols-1 border-b border-black sm:grid-cols-[minmax(190px,1fr)_2fr] lg:grid-cols-[minmax(230px,1fr)_2fr]">
        <aside className="flex min-h-[230px] flex-col justify-between border-b border-black px-6 py-6 sm:min-h-[500px] sm:border-b-0 sm:border-r sm:px-7 lg:min-h-[560px] lg:px-8">
          <div>
            <h2 className="mb-3 text-[12px] font-bold">Our socials</h2>
            <div className="flex items-center gap-1.5">
              <a href="https://www.facebook.com/rohitravelsryk" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex h-[23px] w-[23px] items-center justify-center bg-black text-[#D94F40]"><Facebook className="h-3.5 w-3.5" /></a>
              <a href="https://www.instagram.com/rohitravels/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-[23px] w-[23px] items-center justify-center bg-black text-[#D94F40]"><Instagram className="h-3.5 w-3.5" /></a>
              <a href="https://www.tiktok.com/@rohitravelsryk" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="flex h-[23px] w-[23px] items-center justify-center bg-black text-[#D94F40]"><svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M19.6 6.3a5.6 5.6 0 0 1-3.3-1.1 5.6 5.6 0 0 1-2.2-3.7h-3.3v13.5a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V8.9a6 6 0 0 0-.8-.1 6 6 0 1 0 6 6V8.5a8.9 8.9 0 0 0 5.5 1.9V7.1a5.5 5.5 0 0 1-.0-.8z" /></svg></a>
              <a href="https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp channel" className="flex h-[23px] w-[23px] items-center justify-center bg-black text-[#D94F40]"><MessageCircle className="h-3.5 w-3.5" /></a>
            </div>
          </div>
          <a href="/" aria-label="Rohi International Travels home" className="mt-12 inline-flex w-fit items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black">
            <img src="/favicon.png" alt="Rohi International Travels" width={512} height={454} loading="lazy" decoding="async" className="h-auto max-h-[62px] w-[190px] object-contain object-left" />
          </a>
        </aside>

        <div className="grid grid-cols-2 gap-x-5 gap-y-8 px-5 py-6 sm:grid-cols-2 sm:px-5 lg:grid-cols-4 lg:gap-x-7 lg:px-[18px]">
          <div className="space-y-7">
            <LinkGroup title="Travel Solutions" links={[
              { label: "Umrah packages", href: "/#live-fares" },
              { label: "Group fares", href: "/#live-fares" },
              { label: "Airline tickets", href: "/#live-fares" },
              { label: "Trending destinations", href: "/#trending-destinations" },
            ]} />
            <LinkGroup title="Agent Solutions" links={[
              { label: "B2B agent portal", href: "/agent/login" },
              { label: "Become an agent", href: "/agent/register" },
              { label: "Agent support", href: WA_LINK, external: true },
            ]} />
          </div>
          <LinkGroup title="Bookings" links={[
            { label: "Search live fares", href: "/#live-fares" },
            { label: "Booking assistance", href: WA_LINK, external: true },
            { label: "WhatsApp enquiries", href: WA_LINK, external: true },
            { label: "Fare updates", href: "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f", external: true },
          ]} />
          <LinkGroup title="About Rohi" links={[
            { label: "Home", href: "/" },
            { label: "Our destinations", href: "/#trending-destinations" },
            { label: "Airline partners", href: "/#airline-partners" },
            { label: "Google reviews", href: "https://g.page/r/CU1NtsPDbGPiEAE/review", external: true },
          ]} />
          <LinkGroup title="Connect" links={[
            { label: "WhatsApp", href: WA_LINK, external: true },
            { label: "Facebook", href: "https://www.facebook.com/rohitravelsryk", external: true },
            { label: "Instagram", href: "https://www.instagram.com/rohitravels/", external: true },
            { label: "TikTok", href: "https://www.tiktok.com/@rohitravelsryk", external: true },
          ]} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-black px-5 py-6 sm:grid-cols-4 sm:px-5 lg:grid-cols-4 lg:gap-x-7 lg:py-7 lg:pl-[calc(25%+18px)]">
        <LinkGroup title="Industries" links={[
          { label: "Individual travellers", href: "/#live-fares" },
          { label: "Umrah travellers", href: "/#live-fares" },
          { label: "Travel agents", href: "/agent/login" },
          { label: "Group travel", href: "/#live-fares" },
        ]} />
        <LinkGroup title="Company" links={[
          { label: "About Rohi", href: "/" },
          { label: "Our destinations", href: "/#trending-destinations" },
          { label: "Airline partners", href: "/#airline-partners" },
          { label: "Customer reviews", href: "https://g.page/r/CU1NtsPDbGPiEAE/review", external: true },
        ]} />
        <LinkGroup title="Resources" links={[
          { label: "Live group fares", href: "/#live-fares" },
          { label: "WhatsApp channel", href: "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f", external: true },
          { label: "WhatsApp community", href: "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA", external: true },
          { label: "Google reviews", href: "https://g.page/r/CU1NtsPDbGPiEAE/review", external: true },
        ]} />
        <LinkGroup title="Agent Portal" links={[
          { label: "Agent login", href: "/agent/login" },
          { label: "Register as agent", href: "/agent/register" },
          { label: "Agent enquiries", href: WA_LINK, external: true },
        ]} />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-5 py-6 sm:grid-cols-4 sm:px-5 lg:gap-x-7 lg:py-7 lg:pl-[calc(25%+18px)]">
        <LinkGroup title="Support" links={[
          { label: "WhatsApp support", href: WA_LINK, external: true },
          { label: "Call ${PHONE}", href: `tel:+${WA_PHONE}` },
        ]} />
        <LinkGroup title="Community" links={[
          { label: "WhatsApp channel", href: "https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f", external: true },
          { label: "WhatsApp community", href: "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA", external: true },
        ]} />
        <LinkGroup title="Contact" links={[
          { label: WA2_DISPLAY, href: `tel:${WA2_TEL}` },
          { label: "Landline ${LANDLINE_DISPLAY}", href: `tel:${LANDLINE_TEL}` },
          { label: "rohitravels@gmail.com", href: "mailto:rohitravels@gmail.com" },
        ]} />
        <LinkGroup title="Visit us" links={[
          { label: "Rahim Yar Khan, Pakistan", href: "https://www.google.com/maps/place/Rohi+International+Travels/@28.4225455,70.3078476,17z", external: true },
          { label: "Talk to our team", href: WA_LINK, external: true },
        ]} />
      </div>

      <div className="flex flex-col gap-3 border-t border-black px-5 py-4 text-[10px] leading-relaxed sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p>© {new Date().getFullYear()} Rohi International Travels. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <a href="https://g.page/r/CU1NtsPDbGPiEAE/review" target="_blank" rel="noopener noreferrer" className="hover:opacity-60">Google reviews</a>
          <a href="https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:opacity-60"><Radio className="h-3 w-3" />WhatsApp channel</a>
          <a href="https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:opacity-60"><Users className="h-3 w-3" />Community</a>
          <a href="tel:+923056622988" className="inline-flex items-center gap-1 hover:opacity-60"><Phone className="h-3 w-3" />Call us</a>
          <a href="https://www.google.com/maps/place/Rohi+International+Travels/@28.4225455,70.3078476,17z" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:opacity-60"><MapPin className="h-3 w-3" />Location</a>
        </div>
      </div>
    </footer>
  );
}
