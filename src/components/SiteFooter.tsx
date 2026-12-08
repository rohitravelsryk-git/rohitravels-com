import { useRouter } from "@tanstack/react-router";
import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Radio, Star, Users } from "lucide-react";

const PHONE = "0305 6622988";
const PHONE_TEL = "+923056622988";
const WA_PHONE = "923056622988";
const WA_LINK = `https://wa.me/${WA_PHONE}`;
const WA2_DISPLAY = "0300 9670463";
const WA2_TEL = "+923009670463";
const WA2_LINK = `https://wa.me/${WA2_TEL.replace(/\\D/g, "")}`;
const LANDLINE_DISPLAY = "068 5871647";
const LANDLINE_TEL = "+92685871647";

function openWhatsApp(text?: string) {
  const encoded = text ? `?text=${encodeURIComponent(text)}` : "";
  window.open(`${WA_LINK}${encoded}`, "_blank", "noopener,noreferrer");
}

const footerLink = "w-fit text-sm text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-4 focus-visible:ring-offset-[#17191D]";
const footerHeading = "text-[11px] font-bold uppercase tracking-[0.18em] text-white/90";

export function SiteFooter() {
  const router = useRouter();
  const path = router.state.location.pathname;

  if (path === "/print-format" || path === "/testing" || path.startsWith("/admin") || path === "/agent/login" || (path.startsWith("/agent") && path !== "/agent/register")) return null;

  return (
    <footer className="print:hidden border-t border-white/10 bg-[#17191D] text-white">
      <div className="h-1 w-full bg-[#E2553C]" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.15fr] lg:gap-12">
          <div className="min-w-0">
            <a href="/" className="inline-flex items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C]">
              <img src="/favicon.png" alt="Rohi International Travels" width={512} height={454} loading="lazy" decoding="async" className="h-12 w-12 shrink-0 object-contain" />
              <span className="text-lg font-semibold leading-tight tracking-tight text-white sm:text-xl">Rohi International Travels</span>
            </a>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/60">
              Your trusted travel partner for live group fares, Umrah travel, system ticketing and dependable after-sales support.
            </p>
            <button type="button" onClick={() => openWhatsApp("Hello Rohi International Travels! How can you help me today?")} className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-full bg-[#E2553C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c94732] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#17191D]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Talk to our team
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="mt-6 flex items-center gap-2.5">
              <a href="https://www.facebook.com/rohitravelsryk" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/65 transition hover:border-[#E2553C] hover:bg-white/5 hover:text-white"><Facebook className="h-4 w-4" /></a>
              <a href="https://www.instagram.com/rohitravels/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/65 transition hover:border-[#E2553C] hover:bg-white/5 hover:text-white"><Instagram className="h-4 w-4" /></a>
              <a href="https://www.tiktok.com/@rohitravelsryk" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/65 transition hover:border-[#E2553C] hover:bg-white/5 hover:text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M19.6 6.3a5.6 5.6 0 0 1-3.3-1.1 5.6 5.6 0 0 1-2.2-3.7h-3.3v13.5a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V8.9a6 6 0 0 0-.8-.1 6 6 0 1 0 6 6V8.5a8.9 8.9 0 0 0 5.5 1.9V7.1a5.5 5.5 0 0 1-.0-.8z" /></svg></a>
            </div>
          </div>

          <nav aria-label="Explore Rohi">
            <h2 className={footerHeading}>Explore Rohi</h2>
            <ul className="mt-5 space-y-3.5">
              <li><a href="/" className={footerLink}>Home</a></li>
              <li><a href="/#trending-destinations" className={footerLink}>Trending destinations</a></li>
              <li><a href="/#live-fares" className={footerLink}>Live group fares</a></li>
              <li><a href="/#airline-partners" className={footerLink}>Airline partners</a></li>
            </ul>
          </nav>

          <nav aria-label="Agent services">
            <h2 className={footerHeading}>Agent services</h2>
            <ul className="mt-5 space-y-3.5">
              <li><a href="/agent/login" className={footerLink}>B2B agent portal</a></li>
              <li><a href="/agent/register" className={footerLink}>Become an agent</a></li>
              <li><a href={WA_LINK} target="_blank" rel="noopener noreferrer" className={footerLink}>Group fare enquiries</a></li>
              <li><a href={WA_LINK} target="_blank" rel="noopener noreferrer" className={footerLink}>Booking assistance</a></li>
            </ul>
          </nav>

          <div>
            <h2 className={footerHeading}>Contact & support</h2>
            <ul className="mt-5 space-y-4">
              <li className="flex items-start gap-3 text-sm text-white/70">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/75"><MessageCircle className="h-4 w-4" /></span>
                <div className="min-w-0"><a href={WA_LINK} onClick={(e) => { e.preventDefault(); openWhatsApp(); }} target="_blank" rel="noopener noreferrer" className="font-medium text-white transition hover:text-[#ff8b76]">{PHONE}</a><p className="mt-0.5 text-xs text-white/45">WhatsApp & phone</p></div>
              </li>
              <li className="flex items-start gap-3 text-sm text-white/70">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/75"><Phone className="h-4 w-4" /></span>
                <div className="min-w-0"><a href={`tel:${WA2_TEL}`} className="font-medium text-white transition hover:text-[#ff8b76]">{WA2_DISPLAY}</a><p className="mt-0.5 text-xs text-white/45">Additional contact</p></div>
              </li>
              <li className="flex items-start gap-3 text-sm text-white/70">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/75"><Phone className="h-4 w-4" /></span>
                <a href={`tel:${LANDLINE_TEL}`} className="pt-1.5 font-medium text-white transition hover:text-[#ff8b76]">Landline {LANDLINE_DISPLAY}</a>
              </li>
              <li className="flex items-start gap-3 text-sm text-white/70">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/75"><Mail className="h-4 w-4" /></span>
                <a href="mailto:rohitravels@gmail.com" className="break-all pt-1.5 font-medium text-white transition hover:text-[#ff8b76]">rohitravels@gmail.com</a>
              </li>
              <li className="flex items-start gap-3 text-sm text-white/70">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/75"><MapPin className="h-4 w-4" /></span>
                <a href="https://www.google.com/maps/place/Rohi+International+Travels/@28.4225455,70.3078476,17z" target="_blank" rel="noopener noreferrer" className="pt-1.5 transition hover:text-white">Rahim Yar Khan, Pakistan</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Here to make every journey easier.</p>
            <p className="mt-1 text-xs text-white/45">Connect with Rohi International Travels for fares, bookings and support.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-white/55">
            <a href="https://whatsapp.com/channel/0029VaDCohpDuMReHyrIgs1f" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-white"><Radio className="h-3.5 w-3.5" />WhatsApp channel</a>
            <a href="https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-white"><Users className="h-3.5 w-3.5" />Community</a>
            <a href="https://g.page/r/CU1NtsPDbGPiEAE/review" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-white"><Star className="h-3.5 w-3.5" />Google reviews</a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#111317]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Rohi International Travels. All rights reserved.</p>
          <a href="https://www.google.com/maps/place/Rohi+International+Travels/@28.4225455,70.3078476,17z" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-white"><MapPin className="h-3.5 w-3.5" />Rahim Yar Khan, Pakistan</a>
        </div>
      </div>
    </footer>
  );
}
