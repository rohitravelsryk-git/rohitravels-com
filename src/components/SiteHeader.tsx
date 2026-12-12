import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  BadgePercent,
  Calculator,
  CircleHelp,
  FileCheck2,
  Menu,
  MessageSquareText,
  Newspaper,
  Phone,
  Plane,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { LatestUpdatesButton } from "./LatestUpdatesButton";
import { useQuery } from "@tanstack/react-query";
import { getPsf } from "@/lib/fares.functions";

const WA_PHONE = "923056622988";
const WA_LINK = `https://wa.me/${WA_PHONE}`;

export function SiteHeader() {
  const router = useRouter();
  const path = router.state.location.pathname;
  const [hydrated, setHydrated] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    setHydrated(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);



  const { data: psfData } = useQuery({
    queryKey: ["site-settings", "psf"],
    queryFn: () => getPsf(),
  });

  if (
    path === "/print-format" ||
    path === "/testing" ||
    path.startsWith("/admin") ||
    path === "/agent/login" ||
    (path.startsWith("/agent") && path !== "/agent/register")
  ) {
    return null;
  }

  const isActive = (to: string) =>
    to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);

  return (
    <header
      className={`nav sticky top-0 z-40 w-full bg-black text-white transition-shadow duration-300 print:hidden ${
        scrolled ? "shadow-[0_5px_18px_-10px_rgba(0,0,0,0.28)]" : ""
      }`}
    >
      <a
        href="#route-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-black focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Slim utility bar */}
      <div className="hidden border-b border-white/10 bg-[#242424] lg:block">
        <div className="mx-auto flex h-[32px] max-w-[1440px] items-center justify-end gap-9 px-6 text-[12px] font-semibold text-white/65">
          <Link to="/agent/login" className="text-white transition-colors hover:text-[#E2553C]">Agent Login +</Link>
          <Link to="/contact-us" className="transition-colors hover:text-white">Contact Us +</Link>
        </div>
      </div>

      <div className="mx-auto flex h-[80px] max-w-[1440px] items-center gap-5 px-4 sm:px-6">
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <Link to="/" className="group flex min-w-0 items-center gap-3">
            <img
              src="/favicon.png"
              alt="Rohi International Travels"
              width={512}
              height={454}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="h-11 w-11 shrink-0 object-contain sm:h-12 sm:w-12"
            />
            <span className="hidden truncate text-[20px] font-semibold leading-none tracking-[-0.035em] text-white sm:block">
              Rohi Travels
            </span>
          </Link>

          <Link
            to="/admin"
            title="Admin panel"
            aria-label="Admin panel"
            className="ml-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-none text-navy/35 transition-colors hover:bg-navy/5 hover:text-navy sm:flex"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>

        {/* Desktop category navigation with wide dropdown panels */}
        <nav aria-label="Main" onMouseLeave={() => setOpenMenu(null)} onKeyDown={(event) => { if (event.key === "Escape") setOpenMenu(null); }} className="relative hidden min-w-0 flex-1 items-center justify-center xl:flex">
          <div className="flex h-full items-center gap-0.5">
            {[
              { id: "travel", label: "Our Services", items: [{ label: "Group Fares", to: "/#live-fares", desc: "Live group fare inventory and booking" }, { label: "Discount Vouchers", to: "/discount-vouchers", desc: "Explore available travel savings" }, { label: "All Other Services", to: "/our-services", desc: "Flights, Umrah, Hajj, visas, hotels, transfers and more" }] },
              { id: "tools", label: "Travel tools", items: [{ label: "Verify Visa", to: "/verify-visa", desc: "Check visa information and documents" }, { label: "Calculators", to: "/calculators", desc: "Useful travel calculations" }, { label: "PDF Tools", to: "/pdf-tools", desc: "Manage travel documents" }] },
              { id: "resources", label: "Resources", items: [{ label: "Latest Updates", to: "/latest-updates", desc: "New fares and announcements" }, { label: "Send Your Query", to: "/inquiry", desc: "Fill in a short form — we reply on WhatsApp" }] },
              { id: "company", label: "Company", items: [{ label: "About & Services", to: "/our-services", desc: "Discover Rohi International Travels" }, { label: "Contact Us", to: "/contact-us", desc: "Speak with our travel team" }, { label: "Agent Login", to: "/agent/login", desc: "Access your B2B agent portal" }] },
            ].map((menu) => (
              <div key={menu.id} className="static">
                <button type="button" aria-expanded={openMenu === menu.id}
                  onClick={() => setOpenMenu(openMenu === menu.id ? null : menu.id)}
                  onMouseEnter={() => setOpenMenu(menu.id)}
                  className={"flex h-[76px] items-center gap-1 px-3 text-[13px] font-semibold tracking-[-0.01em] transition-colors hover:text-[#E2553C] " + (openMenu === menu.id ? "text-white" : "text-white/85")}>
                  {menu.label}<span className="text-[10px] text-white/55">{openMenu === menu.id ? "−" : "+"}</span>
                </button>
                {openMenu === menu.id && (
                  <div className="absolute left-0 right-0 top-full z-50 border-t-[3px] border-[#E2553C] bg-white text-black shadow-[0_18px_35px_-18px_rgba(0,0,0,0.45)]" onMouseLeave={() => setOpenMenu(null)}>
                    <div className="mx-auto grid max-w-[1440px] grid-cols-3 gap-8 px-8 py-8">
                      <div className="col-span-1 border-r border-black/10 pr-8">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777]">Explore Rohi</p>
                        <h3 className="mt-3 text-[25px] font-semibold leading-tight tracking-[-0.04em]">{menu.label}</h3>
                        <p className="mt-2 max-w-[250px] text-[13px] leading-5 text-black/60">Travel services, tools and support for a smoother journey.</p>
                      </div>
                      <div className="col-span-2 grid grid-cols-2 gap-x-8">
                        {menu.items.map((item) => (
                          <Link key={item.label} to={item.to as any} search={item.to === "/pdf-tools" ? { portal: undefined } : undefined as any} onClick={() => setOpenMenu(null)} className="group border-b border-black/10 px-2 py-3 transition-colors hover:bg-[#F7F7F7]">
                            <span className="block text-[14px] font-semibold group-hover:text-[#E2553C]">{item.label}<span className="float-right">→</span></span>
                            <span className="mt-1 block text-[11px] leading-4 text-black/55">{item.desc}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </nav>

        <nav aria-label="Contact and account actions" className="ml-auto flex shrink-0 items-center gap-3">
          <LatestUpdatesButton key="latest-updates-btn" className="inline-flex" />

          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with Rohi International Travels on WhatsApp"
            className="hidden h-11 items-center gap-2 bg-[#25D366] px-4 text-[13px] font-semibold text-black transition-opacity hover:opacity-90 xl:inline-flex"
            style={{ clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))" }}
          >
            <Phone className="h-4 w-4 text-white" aria-hidden="true" /> +92 305 6622988
          </a>

          <Link
            to="/agent/login"
            className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white xl:inline-flex"
          >
            <UserRound className="h-4 w-4" /> Login
          </Link>

          {hydrated && !psfData?.registrationHidden && (
            <Link
              to="/agent/register"
              className="hidden h-10 items-center gap-1.5 rounded-md bg-[#C94B35] px-4 text-[12px] font-bold text-white shadow-sm transition-all hover:bg-[#B83D2B] active:scale-[0.98] xl:inline-flex"
            >
              Register Agency
            </Link>
          )}

          <button
            type="button"
            onClick={() => { setOpenMenu(null); setMobileOpen(true); }}
            className="inline-flex h-11 items-center justify-center gap-1.5 border border-white/35 bg-transparent px-3.5 text-white transition-colors hover:bg-white/10 xl:hidden"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
            <span className="text-xs font-bold">Menu</span>
          </button>
        </nav>
      </div>

      {/* Mobile / tablet navigation drawer */}
      {mobileOpen && (
      <div className="fixed inset-0 z-[60] 2xl:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="absolute inset-0 bg-navy/55 backdrop-blur-sm animate-in fade-in duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C]"
        />

        <aside
          className="absolute inset-y-0 right-0 flex w-[min(90vw,390px)] max-w-full flex-col bg-background shadow-2xl animate-in slide-in-from-right duration-200"
          aria-label="Mobile navigation"
        >
          <div className="flex min-h-[68px] items-center justify-between border-b border-border px-4">
            <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-none bg-navy/5 ring-1 ring-gold/40">
                <img src="/favicon.png" alt="" className="h-6 w-6 object-contain" />
              </span>
              <span className="text-sm font-bold text-navy">Rohi International Travels</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C]"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {!psfData?.registrationHidden && (
              <Link
                to="/agent/register"
                onClick={() => setMobileOpen(false)}
                className="mb-4 flex min-h-12 w-full items-center justify-center rounded-md bg-[#C94B35] px-4 text-sm font-bold text-white shadow-sm"
              >
                Register Your Agency
              </Link>
            )}

            <div className="space-y-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <div>
                  <p className="text-base font-black text-navy">Navigation</p>
                  <p className="text-[11px] text-muted-foreground">Everything on Rohi, one easy list.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C]"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-12 items-center rounded-none px-3 text-sm font-bold ${isActive("/") ? "bg-secondary text-navy" : "text-navy/75 hover:bg-secondary"}`}
              >
                Home
              </Link>

              <div className="border-t border-black/10 py-3">
                <p className="px-2 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-black/55">Our Services</p>
                <a href="/#live-fares" onClick={() => setMobileOpen(false)} className="flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-[#E2553C]/10 text-[#E2553C]"><Plane className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Group Fares</span><span className="block text-[11px] leading-4 text-muted-foreground">Live group fare inventory and booking.</span></span>
                </a>
                <Link to="/discount-vouchers" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/discount-vouchers") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-[#E2553C]/10 text-[#E2553C]"><BadgePercent className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Discount Vouchers</span><span className="block text-[11px] leading-4 text-muted-foreground">Explore available travel savings.</span></span>
                </Link>
                <Link to="/our-services" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/our-services") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-[#E2553C]/10 text-[#E2553C]"><BriefcaseBusiness className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">All Other Services</span><span className="block text-[11px] leading-4 text-muted-foreground">Flights, Umrah, Hajj, visas, hotels, transfers and more.</span></span>
                </Link>
                <Link to="/verify-visa" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/verify-visa") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-gold/10 text-gold"><FileCheck2 className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Verify Visa</span><span className="block text-[11px] leading-4 text-muted-foreground">Check visa information and documents.</span></span>
                </Link>
                <Link to="/calculators" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/calculators") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-gold/10 text-gold"><Calculator className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Travel Calculators</span><span className="block text-[11px] leading-4 text-muted-foreground">Useful travel calculations.</span></span>
                </Link>
                <Link to="/pdf-tools" search={{ portal: undefined }} onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/pdf-tools") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-gold/10 text-gold"><FileCheck2 className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">PDF Tools</span><span className="block text-[11px] leading-4 text-muted-foreground">Useful document tools.</span></span>
                </Link>
              </div>

              <div className="border-t border-black/10 py-3">
                <p className="px-2 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-black/55">Offers & Updates</p>
                <Link to="/latest-updates" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/latest-updates") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-gold/10 text-gold"><Newspaper className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Latest Updates</span><span className="block text-[11px] leading-4 text-muted-foreground">New fares, announcements and news.</span></span>
                </Link>
                <Link to="/inquiry" onClick={() => setMobileOpen(false)} className={`flex items-start gap-3 rounded-none px-2 py-3 hover:bg-secondary ${isActive("/inquiry") ? "bg-secondary" : ""}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-none bg-gold/10 text-gold"><MessageSquareText className="h-4 w-4" /></span>
                  <span><span className="block text-sm font-semibold text-foreground">Send Your Query</span><span className="block text-[11px] leading-4 text-muted-foreground">Send a booking or travel request.</span></span>
                </Link>
              </div>

              <div className="border-t border-black/10 py-3">
                <p className="px-2 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-black/55">Support & Agency</p>
                <Link to="/contact-us" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-2 rounded-none px-2 text-sm font-bold text-navy/75 hover:bg-secondary"><CircleHelp className="h-4 w-4" /> Contact Us</Link>
                <Link to="/agent/login" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-2 rounded-none px-2 text-sm font-bold text-navy/75 hover:bg-secondary"><UserRound className="h-4 w-4" /> Agent Login</Link>
                {!psfData?.registrationHidden && (
                  <Link to="/agent/register" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-2 rounded-none bg-gold/10 px-2 text-sm font-black text-navy hover:bg-gold/15"><UserRound className="h-4 w-4 text-gold" /> Register Agency</Link>
                )}
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer" onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center gap-2 rounded-none px-2 text-sm font-bold text-whatsapp hover:bg-secondary"><Phone className="h-4 w-4" /> +92 305 6622988</a>
              </div>
            </div>
          </div>
        </aside>
      </div>
      )}

    </header>
  );
}
