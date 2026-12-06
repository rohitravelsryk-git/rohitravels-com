import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plane, Phone, MessageCircle, MapPin, Check, ShieldCheck, Headphones, Copy as CopyIcon, Printer, Facebook, Instagram, Mail, Users, Radio, Star, Zap, Bell, ArrowUpRight } from "lucide-react";
import { listFares, listAirlines, listServices, getPsf, getAnnouncement, getBannerSettings, type Fare, supabase } from "@/lib/fares.functions";
import { LatestUpdatesButton } from "@/components/LatestUpdatesButton";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { EmptyState } from "@/components/ui/empty-state";
import { useQuery } from "@tanstack/react-query";
import { isReturnFare, isUmrahFare } from "@/lib/umrah";
import { AirlineLogo, DYNAMIC_AIRLINE_IATA } from "@/components/AirlineLogo";
export { AirlineLogo, DYNAMIC_AIRLINE_IATA } from "@/components/AirlineLogo";



const faresQuery = queryOptions({
  queryKey: ["fares"],
  queryFn: () => listFares(),
});

const airlinesQuery = queryOptions({
  queryKey: ["airlines"],
  queryFn: () => listAirlines(),
});

const servicesQuery = queryOptions({
  queryKey: ["inquiry-services"],
  queryFn: () => listServices(),
});

const psfQuery = queryOptions({
  queryKey: ["site-settings", "psf"],
  queryFn: () => getPsf(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home | Rohi International Travels" },
      { name: "description", content: "Experience elite travel solutions with Rohi International Travels. We provide exclusive group fares, real-time airline updates, and professional B2B services since 1991." },
      { property: "og:title", content: "Home | Rohi International Travels" },
      { property: "og:description", content: "Experience elite travel solutions with Rohi International Travels. Exclusive group fares and professional B2B services." },
      { property: "og:url", content: "https://rohitravels.com/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/" }],
  }),

  loader: async ({ context }) => {
    // Every read has a fallback so one unavailable feed cannot take the whole page
    // down, but the failure is recorded: an empty list that came back from a broken
    // read must never be presented as "no fares on offer".
    const failedFeeds: string[] = [];
    const safeEnsure = async (opts: any, fallback: any = []) => {
      try {
        await context.queryClient.ensureQueryData(opts);
      } catch {
        failedFeeds.push(String(opts.queryKey[0]));
        context.queryClient.setQueryData(opts.queryKey, fallback);
      }
    };
    await Promise.all([
      safeEnsure(faresQuery, []),
      safeEnsure(airlinesQuery, []),
      safeEnsure(servicesQuery, []),
      safeEnsure(psfQuery, { psf: 0, showPsfBadge: false }),
    ]);
    return { failedFeeds };
  },
  component: Home,
  errorComponent: ({ error }) => (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-destructive">
        {error instanceof Error ? error.message : String(error)}
      </p>
      <button
        type="button"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </div>
  ),
});

const PHONE = "0305 6622988";
const PHONE_TEL = "+923056622988";
const WA_PHONE = "923056622988";
const WA_LINK = `https://wa.me/${WA_PHONE}`;
const CARD_STYLES = ["destination-ocean", "destination-coral", "destination-forest", "destination-sky", "destination-sunset"] as const;

// Airline partners shown in the homepage ticker — local official logo assets only.
const PARTNER_AIRLINES: { name: string; src: string }[] = [
  { name: "PIA", src: "/airlines/pia.svg" },
  { name: "Airblue", src: "/airlines/airblue.svg" },
  { name: "Flydubai", src: "/airlines/flydubai.svg" },
  { name: "SalamAir", src: "/airlines/salamair.png" },
  { name: "Air Arabia", src: "/airlines/airarabia.svg" },
  { name: "Fly Jinnah", src: "/airlines/flyjinnah.png" },
  { name: "Jazeera Airways", src: "/airlines/jazeera.svg" },
  { name: "Flynas", src: "/airlines/flynas.svg" },
  { name: "AirSial", src: "/airlines/airsial.png" },
  { name: "Serene Air", src: "/airlines/sereneair.svg" },
  { name: "Flyadeal", src: "/airlines/flyadeal.svg" },
  { name: "Saudia", src: "/airlines/saudia.svg" },
];

// Rohi Warm Clay gradients for the 3D trending cards (palette colours only).
const TRENDING_STYLES = [
  "linear-gradient(145deg, #D97757 0%, #B85C3E 100%)",
  "linear-gradient(145deg, #2A2826 0%, #141413 100%)",
  "linear-gradient(145deg, #C4683F 0%, #8A4128 100%)",
  "linear-gradient(145deg, #78716C 0%, #1C1917 100%)",
] as const;

function fareAmount(text: string | null | undefined): number | null {
  const m = (text ?? "").match(/(\d{1,3}(?:,\d{3})+|\d{3,})/);
  if (!m) return null;
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function TrendingCard({ index, city, code, count, low, onSelect }: { index: number; city: string; code: string; count: number; low: number | null; onSelect: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const onMove = (e: { clientX: number; clientY: number; pointerType: string }) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg) translateZ(0)`;
    el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, rotateX: 12 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ delay: Math.min(index, 7) * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="[transform-style:preserve-3d]"
    >
      <button
        ref={ref}
        type="button"
        onClick={onSelect}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ background: TRENDING_STYLES[index % TRENDING_STYLES.length] }}
        className="group relative flex h-52 w-full flex-col justify-between overflow-hidden rounded-2xl p-5 text-left text-white shadow-[0_18px_40px_-18px_rgba(20,20,19,0.55)] transition-[transform,box-shadow] duration-300 ease-out [transform-style:preserve-3d] hover:shadow-[0_28px_50px_-20px_rgba(20,20,19,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757] focus-visible:ring-offset-2"
        aria-label={`See ${count} live ${count === 1 ? "fare" : "fares"} to ${city}`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,0.22), transparent 55%)" }} />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-1 select-none font-sans text-[88px] font-black leading-none tracking-tighter text-white/10 [transform:translateZ(30px)]">{code}</span>
        <div className="relative [transform:translateZ(40px)]">
          <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-white/70">Group fares to</span>
          <div className="mt-1 font-sans text-2xl font-semibold leading-tight">{titleCase(city)}</div>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">{count} live {count === 1 ? "fare" : "fares"}</span>
        </div>
        <div className="relative flex items-end justify-between gap-3 [transform:translateZ(50px)]">
          {low != null ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70">From PKR</span>
              <span className="font-sans text-[26px] font-bold tabular-nums leading-none">{low.toLocaleString("en-US")}</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-white/85">Fare on WhatsApp</span>
          )}
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#141413]"><ArrowUpRight className="h-5 w-5" /></span>
        </div>
      </button>
    </motion.div>
  );
}

export function openWhatsApp(text?: string) {
  const encoded = text ? `?text=${encodeURIComponent(text)}` : "";
  // wa.me: on mobile opens the WhatsApp app directly; on desktop shows the
  // "Continue to Chat" page letting the user choose WhatsApp Web or the Desktop app.
  const url = `${WA_LINK}${encoded}`;
  // Always open in a new tab; never navigate the current page away.
  window.open(url, "_blank", "noopener,noreferrer");
}

// Format any fare text to "15,000 PKR" when it contains a number.
// Non-numeric strings (e.g. "FARE ON WHATSAPP") have any trailing arrow
// glyph stripped (some fares have "→" typed into price_text in the admin
// panel) and are otherwise returned unchanged.
export function formatFare(priceText: string | null | undefined): string {
  if (!priceText) return priceText ?? "";
  const m = priceText.match(/(\d{1,3}(?:,\d{3})+|\d{3,})/);
  if (!m) return priceText.replace(/\s*(→|->|>)+\s*$/, "").trim();
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  if (!Number.isFinite(n)) return priceText.replace(/\s*(→|->|>)+\s*$/, "").trim();
  return `${n.toLocaleString("en-US")} PKR`;
}

// Homepage commission: adds a markup to every fare's price_text on the public
// site only. Agent B2B portal + admin panel keep showing the raw price.
export function applyCommission(priceText: string | null | undefined, commission: number): string {
  if (!priceText) return priceText ?? "";
  const m = priceText.match(/(\d{1,3}(?:,\d{3})+|\d{3,})/);
  if (!m) return priceText;
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  if (!Number.isFinite(n)) return priceText;
  return `${(n + (commission || 0)).toLocaleString("en-US")} PKR`;
}

function Home() {
  const qc = useQueryClient();
  const { failedFeeds } = Route.useLoaderData();
  const { data: fares, refetch, isFetching } = useSuspenseQuery(faresQuery);
  // Only while the schedule is actually blank: once a refetch brings rows back the
  // failure was recovered and the notice would be misleading.
  const faresUnavailable = failedFeeds.includes("fares") && fares.length === 0;

  useEffect(() => {
    const channel = supabase
      .channel("public-fares-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "fares" }, () => {
        qc.invalidateQueries({ queryKey: ["fares"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  // Not suspense: airline logos only decorate the schedule, and services only feed
  // the inquiry dropdown. Neither should replace the fare table with an error.
  const { data: airlines = [] } = useQuery(airlinesQuery);
  const { data: services = [] } = useQuery(servicesQuery);
  const { data: psfData } = useSuspenseQuery(psfQuery);

  
  const { data: bannerData } = useQuery({
    queryKey: ["site-settings", "banner_settings"],
    queryFn: () => getBannerSettings(),
  });

  const commission = psfData?.psf ?? 0;

  for (const a of airlines) {
    if (a.name && a.iata_code) {
      DYNAMIC_AIRLINE_IATA[a.name.toUpperCase().replace(/[^A-Z0-9]/g, "")] = a.iata_code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    }
  }
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroCopied, setHeroCopied] = useState(false);
  const [activeCat, setActiveCat] = useState<string>("ALL");

  const categories = useMemo(() => {
    const s = new Set<string>();
    fares.forEach((f) => {
      if (f.destination) s.add(f.destination.toUpperCase());
    });
    const base = ["ALL", ...Array.from(s).sort()];
    if (fares.some((f) => isUmrahFare(f))) {
       if (!base.includes("UMRAH")) base.push("UMRAH");
    }
    return base;
  }, [fares]);

  const filtered = useMemo(() => {
    return fares.filter((f) => {
      if (activeCat === "UMRAH") {
        return isUmrahFare(f);
      }
      if (activeCat !== "ALL" && f.destination?.toUpperCase() !== activeCat) return false;
      return true;
    });
  }, [fares, activeCat]);

  const buildBookNowText = (f: Fare, lines: string[]) => {
    const isReturn = isReturnFare(f);
    let body = "";
    if (isReturn) {
      const [dep, ret] = (f.flight_details || "").split("--- RETURN ---").map(s => s.trim());
      body = `*Departure:*\n${dep}\n\n*Return:*\n${ret}`;
    } else {
      body = lines.join("\n\n");
    }

    return `Salaam, I want to book this fare:
*${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*

*${f.airline.toUpperCase()}*

${body}

Baggage: *${normalizeBaggageText(f.baggage)}*

Fare: *${applyCommission(f.price_text, psfData?.psf ?? 0)}*`;
  };

  // Hero schedule rows and the WhatsApp-ready copy both come from the same
  // list, so what an agent copies is exactly what the card shows.
  const heroScheduleLines = (f: Fare) => cleanFlightLines(f).slice(0, 3).map(formatScheduleLine);
  const buildHeroCopyText = (f: Fare, lines: string[]) => {
    const flag = URDU_MAP[f.destination.toUpperCase().replace(/\s+/g, "")] ? "🇸🇦" : "✈️";
    const baggage = normalizeBaggageText(f.baggage);
    const fare = applyCommission(f.price_text, commission).trim() || "FARE ON WHATSAPP";
    return [
      `${flag} *${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*`,
      "",
      f.airline.toUpperCase(),
      "",
      lines.join("\n"),
      "",
      `Baggage: ${baggage || "Included"}`,
      "",
      `Fare: ${fare}`,
    ].join("\n");
  };
  // Hero spotlights Group Fares only — the ones agents can book as a block,
  // managed via the Group Fares fields in the admin panel.
  const heroFares = useMemo(
    () => fares.filter((f) => f.group_type === "self" || f.group_type === "party"),
    [fares]
  );

  // Auto-rotate the featured Group Fare every 4.5 seconds.
  useEffect(() => {
    if (heroFares.length <= 1) return;
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % heroFares.length), 4500);
    return () => clearInterval(t);
  }, [heroFares.length]);

  // Preload the next hero image so the crossfade is seamless
  useEffect(() => {
    if (heroFares.length <= 1) return;
    const next = heroFares[(heroIdx + 1) % heroFares.length];
    if (!next) return;
    const img = new Image();
    img.src = heroImageFor(next);
  }, [heroIdx, heroFares]);


  // Keep the spotlight valid when fares are added or deleted in the admin panel.
  useEffect(() => {
    if (heroFares.length && heroIdx >= heroFares.length) setHeroIdx(0);
  }, [heroFares.length, heroIdx]);

  const hero: Fare | undefined = heroFares[heroIdx];
  const heroLines = hero ? heroScheduleLines(hero) : [];
  async function onHeroCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setHeroCopied(true);
      setTimeout(() => setHeroCopied(false), 1500);
    } catch {}
  }

  const byCategory = useMemo(() => {
    const m = new Map<string, number>();
    fares.forEach((f) => m.set(f.category, (m.get(f.category) ?? 0) + 1));
    return m;
  }, [fares]);

  return (

    <div className="min-h-screen bg-background">
      {/* Latest updates notification is mounted globally in __root via <GlobalAnnouncement /> */}

      
      <GlobalAnnouncementBanner />



      {/* Latest Updates notification is mounted globally in __root via <GlobalAnnouncement /> */}



      {/* Hero */}
      <main>
      <section className="hero-premium relative overflow-hidden px-4 py-8 md:px-8 md:py-12">
        <div className="hero-mosaic-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="mx-auto max-w-7xl">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} className="relative mx-auto max-w-4xl text-center">
            <Text variant="small" className="mb-3 text-sm font-semibold text-accent leading-[normal]">Travel expertise since 1991</Text>
            <Heading level={1} className="text-4xl font-medium uppercase leading-[1.02] text-foreground sm:text-5xl lg:text-7xl tracking-normal">
              Rohi <span className="text-accent">International</span> Travels
            </Heading>
            <Text variant="small" className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">Live group fares, B2B Ticketing, Travel Insurance, Appointments, Visit Visas—brought together all in one place.</Text>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg"><a href="#live-fares">Browse live fares</a></Button>
              {!psfData?.registrationHidden && <Button asChild size="lg" variant="outline"><Link to="/agent/register">Register your agency</Link></Button>}
            </div>
          </motion.div>

          {hero && (
            <AnimatePresence mode="wait">
              <motion.div
                key={hero.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45 }}
                className="relative mx-auto mt-7 grid max-w-5xl overflow-hidden rounded-lg bg-primary text-primary-foreground shadow-hero md:grid-cols-[0.9fr_1.1fr]"
              >
                <div className="relative z-10 hidden flex-col justify-between p-5 md:flex md:p-7">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase text-primary-foreground/60">
                      <span className="h-2 w-2 rounded-full bg-booking-green" /> Live group fare
                    </div>
                    <Text variant="small" className="font-urdu mt-3 text-[30px] leading-[1.7] text-primary-foreground md:text-[42px]" lang="ur" dir="rtl">
                      {urduName(hero.origin, hero.origin_code)} {urduName(hero.destination, hero.destination_code)}
                    </Text>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {!psfData?.registrationHidden && <Button asChild size="lg" variant="outline" className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/agent/register">Register your agency</Link></Button>}
                  </div>
                </div>

                <div className="relative flex items-center justify-center overflow-hidden bg-secondary p-4 md:p-5">
                  <div className="hero-work-orbit absolute h-64 w-64 rounded-full border border-border md:h-80 md:w-80" aria-hidden="true" />
                  <div className="hero-work-orbit-reverse absolute h-44 w-44 rounded-full border border-border" aria-hidden="true" />
                  <div className="relative z-10 w-full max-w-md rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg md:p-5">
                    <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
                      <div className="min-w-0">
                        <Text variant="small" className="text-xs font-semibold uppercase text-muted-foreground leading-[normal]">Featured live fare</Text>
                        <Text variant="body" className="mt-1 font-sans text-2xl font-semibold text-foreground leading-[normal]">{hero.origin} to {hero.destination}</Text>
                        {hero.airline && (
                          <div className="mt-2 flex items-center gap-3">
                            <span className="flex h-11 min-w-[96px] max-w-[120px] shrink-0 items-center justify-center rounded-md border border-border bg-white px-2.5 shadow-xs">
                              <AirlineLogo name={hero.airline} height={34} className="max-h-8 w-auto" />
                            </span>
                            <span className="truncate text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{hero.airline}</span>
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-booking-blue-soft px-3 py-1 text-xs font-semibold text-booking-ink">{classifyRoute(hero) === "DIRECT" ? "Direct" : classifyRoute(hero) === "CONNECTING" ? "Connecting" : "Direct / Connecting"}</span>
                    </div>
                    <div className="space-y-2 py-3 text-sm">
                      <div>
                        <Text variant="small" className="text-xs text-muted-foreground leading-[normal]">Flight details</Text>
                        <div className="mt-1 space-y-0.5 font-sans tabular-nums text-[12px] font-semibold uppercase leading-snug">
                          {heroLines.map((line) => (
                            <Text variant="body" key={line} className="text-[inherit] leading-[inherit] text-inherit">{line}</Text>
                          ))}
                        </div>
                      </div>
                      <div><Text variant="small" className="text-xs text-muted-foreground leading-[normal]">Baggage</Text><Text variant="body" className="mt-1 font-semibold text-[inherit] text-inherit leading-[normal]">{normalizeBaggageText(hero.baggage) || "Included"}</Text></div>
                    </div>
                    <div className="flex items-end justify-between gap-4 border-t border-border pt-3">
                      <div><Text variant="small" className="text-xs text-muted-foreground leading-[normal]">Current fare</Text><Text variant="body" className="mt-1 text-xl font-bold text-foreground leading-[normal]">{formatFare(applyCommission(hero.price_text, commission))}</Text></div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void onHeroCopy(buildHeroCopyText(hero, heroLines))}
                        title="Copy this fare in WhatsApp format"
                        className="shrink-0"
                      >
                        <CopyIcon className="h-3.5 w-3.5" /> {heroCopied ? "Copied" : "Copy fare"}
                      </Button>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button className="flex-1" onClick={() => openWhatsApp(buildBookNowText(hero, heroLines))}>Book this fare</Button>
                      {!psfData?.registrationHidden && <Button asChild variant="outline" className="flex-1 md:hidden"><Link to="/agent/register">Register</Link></Button>}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

      </section>




      {/* Airline partners — news-style ticker */}
      <section aria-label="Airline partners" className="relative overflow-hidden bg-[#D97757]">
        <div className="mx-auto flex max-w-7xl items-stretch">
          <div className="relative z-10 flex shrink-0 items-center gap-2 bg-[#141413] px-4 py-3 text-[10.5px] font-bold uppercase tracking-[0.24em] text-white md:px-6">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D97757] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#D97757]" /></span>
            <span className="hidden sm:inline">Airline Partners</span><span className="sm:hidden">Partners</span>
            <span aria-hidden="true" className="absolute -right-3 top-0 h-full w-6 skew-x-[-16deg] bg-[#141413]" />
          </div>
          <div className="group relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
            <div className="flex w-max items-center gap-3 py-2.5 pl-6 animate-[marquee-x_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...PARTNER_AIRLINES, ...PARTNER_AIRLINES].map((a, i) => (
                <div key={`${a.name}-${i}`} aria-hidden={i >= PARTNER_AIRLINES.length} className="flex h-9 shrink-0 items-center gap-3">
                  <span className="flex h-9 w-[104px] items-center justify-center rounded-lg bg-[#FAF9F5] px-3 shadow-sm ring-1 ring-black/5">
                    <img src={a.src} alt={i < PARTNER_AIRLINES.length ? a.name : ""} loading="lazy" decoding="async" className="max-h-6 max-w-full object-contain" />
                  </span>
                  <span aria-hidden="true" className="text-xs text-white/70">✦</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trending destinations — hidden entirely when there's no live inventory, so a
          "0 fares available" card never leads the page's featured content. */}
      {!faresUnavailable && fares.length > 0 && (() => {
        const m = new Map<string, { city: string; code: string; count: number; low: number | null }>();
        fares.forEach((f) => {
          const key = f.destination_code || f.destination;
          const n = fareAmount(applyCommission(f.price_text, commission));
          const prev = m.get(key);
          if (prev) {
            prev.count += 1;
            if (n != null && (prev.low == null || n < prev.low)) prev.low = n;
          } else m.set(key, { city: f.destination, code: f.destination_code, count: 1, low: n });
        });
        const dests = Array.from(m.values()).sort((a, b) => b.count - a.count).slice(0, 8);
        const airlineCount = new Set(fares.map((f) => f.airline)).size;
        const routeCount = new Set(fares.map((f) => `${f.origin_code}-${f.destination_code}`)).size;
        return (
      <section className="mt-12 bg-[#F4EFEA] py-14">
        <div className="mx-auto max-w-7xl px-4">
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Text variant="small" className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#D97757] leading-[normal]">Live group fares</Text>
              <Heading level={2} className="mt-2 font-sans text-3xl font-semibold tracking-tight text-[#1C1917] md:text-4xl">Trending Destinations</Heading>
            </div>
            <Text variant="small" className="max-w-sm text-sm text-[#78716C] leading-relaxed md:text-right">
              <span className="font-semibold text-[#1C1917]">{fares.length}</span> live fares · <span className="font-semibold text-[#1C1917]">{airlineCount}</span> airlines · <span className="font-semibold text-[#1C1917]">{routeCount}</span> routes. Tap a destination to see its fares.
            </Text>
          </motion.div>
          <div className="mt-8 grid grid-cols-1 gap-5 [perspective:1200px] sm:grid-cols-2 lg:grid-cols-4">
            {dests.map((d, i) => (
              <TrendingCard
                key={d.code || d.city}
                index={i}
                city={d.city}
                code={d.code}
                count={d.count}
                low={d.low}
                onSelect={() => {
                  setActiveCat(d.city.toUpperCase());
                  document.getElementById("live-fares")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            ))}
          </div>
        </div>
      </section>
        );
      })()}

      {/* Destination filter pills */}
      <section className="mx-auto mt-8 max-w-7xl px-4">
        <div className="flex snap-x flex-wrap gap-2 pb-2" role="group" aria-label="Filter fares by destination">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`min-h-10 shrink-0 snap-start rounded-full px-5 text-xs font-bold uppercase transition ${
                activeCat === c
                  ? "bg-primary text-primary-foreground shadow-md ring-2 ring-accent/40"
                  : "border border-border bg-card text-card-foreground hover:border-accent hover:bg-secondary"
              }`}
            >
              {c === "ALL" ? "ALL DESTINATIONS" : c}
            </button>
          ))}
        </div>
      </section>

      {/* Fare list */}
      <section id="live-fares" className="mx-auto mt-12 max-w-7xl px-4 pb-16 animate-premium-fade-up scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Text variant="small" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#D97757] leading-[normal]">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D97757] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#D97757]" /></span>
              Live now
            </Text>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <Heading level={2} className="font-sans text-3xl font-semibold tracking-tight text-[#1C1917] md:text-4xl">
                {activeCat === "ALL" ? "All Live Fares" : titleCase(activeCat)}
              </Heading>
              <span className="rounded-full bg-[#141413] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
                {faresUnavailable ? "temporarily unavailable" : `${filtered.length} ${filtered.length === 1 ? "result" : "results"}`}
              </span>
            </div>
          </div>
          <Text variant="small" className="max-w-sm text-sm text-[#78716C] leading-relaxed md:text-right">
            Every fare here is a real group seat block. Book Now opens WhatsApp with the details filled in.
          </Text>
        </div>
        {faresUnavailable && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-booking-amber/40 bg-booking-canvas px-4 py-3"
          >
            <Text variant="small" className="text-sm text-foreground leading-[normal]">
              The live fare schedule could not be read just now. Nothing has been removed — please try again.
            </Text>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-booking-amber/40 bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-booking-canvas"
            >
              Try again
            </button>
          </div>
        )}
        {filtered.length > 0 && (
          <div className="mt-5 hidden overflow-hidden rounded-t-2xl bg-navy text-navy-foreground lg:block">
            <div className="grid lg:grid-cols-[88px_minmax(0,1.4fr)_minmax(0,1.6fr)_92px_minmax(0,1.05fr)_128px_156px] items-center gap-4 px-5 py-3 font-sans text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/85">
              <span>Airline</span>
              <span>Route</span>
              <span>Flight Schedule</span>
              <span className="text-center">Baggage</span>
              <span className="text-center">Sector</span>
              <span className="text-right">Fare</span>
              <span className="text-center">Actions</span>
            </div>
            <div className="h-[3px] bg-gold" aria-hidden="true" />
          </div>
        )}
        <div className={`grid grid-cols-1 gap-2.5 lg:gap-0 lg:overflow-hidden lg:rounded-b-2xl lg:shadow-[var(--shadow-card)] lg:ring-1 lg:ring-border ${filtered.length > 0 ? "mt-5 lg:mt-0" : "mt-5"}`}>
          {filtered.map((f, i) => (
            <div key={f.id} className="animate-premium-fade-up" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}>
              <FareCard f={f} commission={commission} />
            </div>
          ))}
          {filtered.length === 0 && !faresUnavailable && (
            <div className="col-span-full [&>div]:rounded-none [&>div]:bg-transparent [&>div]:p-10 [&>div]:shadow-none [&_h3]:text-sm [&_h3]:font-normal [&_h3]:tracking-normal [&_h3]:text-muted-foreground [&_p]:hidden">
              <EmptyState title={activeCat === "ALL" ? "No live fares right now." : `No fares for ${activeCat} right now.`} description="" />
              {activeCat !== "ALL" && (
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveCat("ALL")}
                    className="rounded-full border border-border bg-card px-4 py-2 text-xs font-bold uppercase text-card-foreground transition hover:border-accent hover:bg-secondary"
                  >
                    Clear filter — show all destinations
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      </main>

      {/* Our Services — rotating marquee */}
      {services.length > 0 && (
        <section id="our-services" className="bg-gradient-to-b from-secondary/40 via-white to-secondary/40 py-16 mb-12 md:mb-16 animate-premium-fade-up">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-8 text-center">
              <Text variant="small" className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold leading-[normal]">What we offer</Text>
              <Heading level={2} className="mt-1 font-sans text-3xl font-black text-navy md:text-4xl tracking-normal">Our Services</Heading>
              <div className="mx-auto mt-2 block h-0.5 w-16 rounded-full bg-gold" aria-hidden="true" />
              <Text variant="small" className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground leading-[normal]">Tap any service to send an instant inquiry — we reply within minutes.</Text>
            </div>
            <div role="region" aria-label="Our services, scrolling automatically — hover or focus to pause" className="group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
              <div className="flex w-max gap-5 animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] py-2">
                {[...services, ...services].map((s, i) => {
                  const img = serviceImageFor(s.label);
                  return (
                    <Link
                      key={`${s.id}-${i}`}
                      to="/contact-us"
                      search={{ service: s.label }}
                      className="group/card relative flex h-44 w-64 flex-shrink-0 overflow-hidden rounded-2xl border border-gold/30 shadow-lg ring-1 ring-black/5 transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] hover:-translate-y-1.5 hover:shadow-xl hover:ring-gold"
                    >
                      <img
                        src={img}
                        alt={`Travel service: ${s.label}`}
                        loading="lazy"
                        width={800} height={600} decoding="async"
                        onError={(e) => {
                          // Hotlinked photo went missing: swap to the default once instead of showing a grey box.
                          const el = e.currentTarget;
                          if (el.src !== SERVICE_DEFAULT_IMAGE) el.src = SERVICE_DEFAULT_IMAGE;
                        }}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover/card:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-transparent" />
                      <div className="relative z-10 mt-auto flex w-full items-end justify-between gap-2 p-4">
                        <div>
                          <Text variant="small" className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold leading-[normal]">Book now</Text>
                          <Heading level={3} className="mt-1 font-sans text-lg font-black leading-tight text-white drop-shadow tracking-normal">{s.label}</Heading>
                        </div>
                        <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gold text-white shadow-lg transition group-hover/card:scale-110">
                          <Plane className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
            <div className="mt-8 text-center">
              <Text variant="small" className="text-xs text-muted-foreground leading-[normal]">Need one of these?</Text>
              <Link
                to="/contact-us"
                className="mt-3 inline-flex h-[38px] items-center gap-2 rounded-full bg-gold px-4 text-[11px] font-black uppercase tracking-widest text-gold-foreground shadow-sm transition-all hover:scale-105 hover:opacity-90 active:scale-95"
              >
                Send Your Query
              </Link>
            </div>
          </div>
        </section>
      )}



      {/* Footer rendered globally by __root.tsx */}

    </div>
  );
}

const MONTH_LIST = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTH_ABBRS = new Set(MONTH_LIST);

type ParsedLeg = { day: number | null; month: number | null; from: string; to: string };

/** Parses a schedule line such as "06 DEC KHI MCT 2340 0030" (also
 * "06DECKHI-MCT") into its date and sector. Month abbreviations are never
 * read as airport codes. */
function parseLeg(line: string): ParsedLeg | null {
  const up = line.toUpperCase().trim();
  const dm = up.match(/^(\d{1,2})\s*([A-Z]{3})/);
  let day: number | null = null;
  let month: number | null = null;
  let rest = up;
  if (dm && MONTH_ABBRS.has(dm[2])) {
    day = parseInt(dm[1], 10);
    month = MONTH_LIST.indexOf(dm[2]);
    rest = up.slice(dm[0].length);
  }
  const m = rest.match(/([A-Z]{3})\s*[-\/→\s]\s*([A-Z]{3})(?![A-Z])/);
  if (!m || MONTH_ABBRS.has(m[1]) || MONTH_ABBRS.has(m[2])) return null;
  return { day, month, from: m[1], to: m[2] };
}

/** Days from leg a's date to leg b's date (handles Dec → Jan). null when
 * either leg carries no date. */
function dayGap(a: ParsedLeg, b: ParsedLeg): number | null {
  if (a.day == null || a.month == null || b.day == null || b.month == null) return null;
  const t1 = Date.UTC(2001, a.month, a.day);
  let t2 = Date.UTC(2001, b.month, b.day);
  if (t2 < t1) t2 = Date.UTC(2002, b.month, b.day);
  return Math.round((t2 - t1) / 86400000);
}

/** Marks which schedule lines are part of a connecting chain. Two lines form
 * a connection only when the stopover repeats (first leg's arrival = next
 * leg's departure, e.g. KHI MCT then MCT JED) AND the next leg flies the
 * same day, the next day, or carries no date of its own. Separate dates on
 * the same route (06 DEC KHI JED, 13 DEC KHI JED) are direct departures, and
 * a return leg days later is not a stopover. */
function connectingLineFlags(lines: string[]): boolean[] {
  const legs = lines.map(parseLeg);
  const flags = lines.map(() => false);
  for (let i = 0; i + 1 < legs.length; i++) {
    const a = legs[i];
    const b = legs[i + 1];
    if (!a || !b) continue;
    if (a.to !== b.from || a.from === a.to || b.from === b.to) continue;
    const gap = dayGap(a, b);
    if (b.day == null || (gap != null && gap >= 0 && gap <= 1)) {
      flags[i] = true;
      flags[i + 1] = true;
    }
  }
  return flags;
}

function isConnecting(f: Fare) {
  return classifyRoute(f) !== "DIRECT";
}

/** Classifies a fare's routing as DIRECT, CONNECTING, or MIXED. A line is
 * connecting when it is part of a stopover chain (see connectingLineFlags)
 * or names 3+ airports itself (e.g. "KHI MCT JED"); everything else is a
 * direct departure. */
function classifyRoute(f: Fare): "DIRECT" | "CONNECTING" | "MIXED" {
  const scheduleLines = cleanFlightLines(f);
  if (!scheduleLines.length) return "DIRECT";
  const chain = connectingLineFlags(scheduleLines);
  let anyDirect = false;
  let anyConnecting = false;
  scheduleLines.forEach((line, i) => {
    const dateMatch = line.match(/^(\d{1,2}\s*[A-Za-z]{3})/);
    const rest = dateMatch ? line.slice(dateMatch[1].length) : line;
    const codes = new Set((rest.toUpperCase().match(/[A-Z]{3}(?![A-Z])/g) || []).filter((c) => !MONTH_ABBRS.has(c)));
    if (chain[i] || codes.size >= 3) anyConnecting = true;
    else anyDirect = true;
  });
  if (anyDirect && anyConnecting) return "MIXED";
  return anyConnecting ? "CONNECTING" : "DIRECT";
}

export function formatFlightDate(d: string) {
  if (!d) return "";
  // Check for both ddMMM and dd MMM formats
  const formatted = d.replace(/^(\d{1,2})\s*([A-Za-z]{3})$/i, "$1 $2").toUpperCase();
  return formatted;
}
export function formatFlightLine(f: { flight_date: string; origin_code: string; destination_code: string; depart_time?: string | null; arrive_time?: string | null }) {
  return [formatFlightDate(f.flight_date), f.origin_code?.toUpperCase(), f.destination_code?.toUpperCase(), f.depart_time, f.arrive_time]
    .filter(Boolean).join(" ");
}

/** Reformats one raw schedule line into "DD MON FROM TO DEP ARR" (e.g.
 * "26 SEP KHI JED 1345 1605") using the first leg's origin/departure and the
 * last leg's destination/arrival —
 * computed live from the airport codes and times actually present in the
 * line, not hardcoded per route. No intermediate stopover airport is ever
 * shown here (in English or Urdu); the DIRECT/CONNECTING/MIXED pill alone
 * signals a stopover. Falls back to the original line untouched if it
 * doesn't cleanly parse into matching code/time pairs. */
export function formatScheduleLine(line: string): string {
  const dateMatch = line.match(/^(\d{1,2}\s*[A-Za-z]{3})/);
  const date = dateMatch ? formatFlightDate(dateMatch[1]) : "";
  const rest = dateMatch ? line.slice(dateMatch[1].length) : line;

  const codes = (rest.match(/\b[A-Z]{3}\b/g) || []).filter((c) => !/^\d/.test(c) && !MONTH_ABBRS.has(c));
  const times = rest.match(/\b\d{3,4}\b/g) || [];

  if (codes.length < 2 || times.length < 2 || codes.length % 2 !== 0 || times.length % 2 !== 0 || codes.length !== times.length) {
    return line;
  }

  // Collapse to just the overall origin -> final destination, using the
  // first leg's departure time and the last leg's arrival time. No
  // stopover city/airport or intermediate leg is shown, even for
  // connecting flights — the CONNECTING status pill elsewhere is what
  // signals that.
  const origin = codes[0];
  const finalDest = codes[codes.length - 1];
  const depTime = times[0];
  const arrTime = times[times.length - 1];
  return [date, origin, finalDest, depTime, arrTime].filter(Boolean).join(" ");
}

function normalizeBaggageText(value?: string | null) {
  return (value ?? "")
    .replace(/\s*KG$/i, " KG")
    .replace(/\+(\d)(?!\d)/g, "+0$1")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueCleanLines(lines: string[]) {
  const seen = new Set<string>();
  return lines
    .map((line) => line.replace(/\*/g, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .filter((line) => {
      const key = line.toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function cleanFlightLines(f: Fare) {
  const rawLines = (f.flight_details ?? "").replace(/--- RETURN ---/g, "\n").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const flightLinePattern = /^\d{1,2}\s*[A-Z]{3}/i;
  const datedLinePattern = /^\d{1,2}\s*[A-Z]{3}/i;
  // console.log('DEBUG cleanFlightLines:', { rawLines });
  const fallback = formatFlightLine(f);

  if (!rawLines.length) return fallback ? [fallback] : [];

  const flightOnly = rawLines.filter((line) => flightLinePattern.test(line) || datedLinePattern.test(line));
  if (flightOnly.length) return uniqueCleanLines(flightOnly);

  return uniqueCleanLines(rawLines).filter((line) => {
    const plain = line.replace(/[*_~]/g, "").trim();
    if (/^(book|fare|baggage)\s*:/i.test(plain)) return false;
    if (/wa\.me|whatsapp|rohi international|abdul razzaq|0305|923056622988/i.test(plain)) return false;
    return true;
  });
}

function buildBookNowText(f: Fare, scheduleLines: string[]) {
  const baggage = normalizeBaggageText(f.baggage);
  const fareText = (f.price_text || "FARE ON WHATSAPP").replace(/^fare\s*:\s*/i, "").trim() || "FARE ON WHATSAPP";
  const firstLeg = scheduleLines[0];
  const flag = firstLeg ? (URDU_MAP[f.destination.toUpperCase().replace(/\s+/g, "")] ? "🇸🇦" : "✈️") : "✈️";

  // Check if it's a direct flight: 
  // 1. Only one schedule line
  // 2. The flight codes in that line match the fare's origin/destination codes
  const isDirect = scheduleLines.length === 1;
  return [
    `${flag} *${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*`,
    "",
    `*${f.airline.toUpperCase()}*`,
    "",
    scheduleLines.join("\n\n"),
    "",
    baggage ? `Baggage: *${baggage}*` : "",
    `Fare: *${fareText}*`,
  ].filter(line => line !== undefined).join("\n");
}

/** "2340" -> "23:40"; leaves anything else untouched. */
function hhmm(t?: string) {
  if (!t) return "";
  const d = t.padStart(4, "0");
  return /^\d{4}$/.test(d) ? `${d.slice(0, 2)}:${d.slice(2)}` : t;
}

type LineInfo = { date: string; codes: string[]; times: string[] };

function lineInfo(line: string): LineInfo {
  const dateMatch = line.match(/^(\d{1,2}\s*[A-Za-z]{3})/);
  const date = dateMatch && MONTH_ABBRS.has(dateMatch[1].replace(/[\d\s]/g, "").toUpperCase()) ? formatFlightDate(dateMatch[1]) : "";
  const rest = date && dateMatch ? line.slice(dateMatch[1].length) : line;
  const codes = (rest.toUpperCase().match(/[A-Z]{3}(?![A-Z])/g) || []).filter((c) => !MONTH_ABBRS.has(c));
  const times = rest.match(/\b\d{3,4}\b/g) || [];
  return { date, codes, times };
}

function FareCard({ f, commission = 0 }: { f: Fare; commission?: number }) {
  const [copied, setCopied] = useState(false);
  const scheduleLines = cleanFlightLines(f);
  const displayPrice = applyCommission(f.price_text, commission);

  // Extract unique sectors from schedule lines (e.g. KHI MCT, MCT MED).
  // Strip each line's leading date token first — otherwise a month
  // abbreviation like "SEP"/"OCT" gets matched as the first airport code
  // in the pair (e.g. "SEP KHI"), wrongly flagging a direct flight as a
  // stopover.
  const segments = scheduleLines.map(line => {
    const dateMatch = line.match(/^(\d{1,2}\s*[A-Za-z]{3})/);
    const rest = dateMatch ? line.slice(dateMatch[1].length) : line;
    // Look for patterns like KHI MCT or KHI-MCT or KHI/MCT
    const m = rest.match(/\b([A-Z]{3})\s*[-\/→\s]\s*([A-Z]{3})\b/);
    return m ? `${m[1]} ${m[2]}` : null;
  }).filter(Boolean);

  const isReturn = f.flight_details?.includes("--- RETURN ---");
  const isDirect = classifyRoute(f) === "DIRECT";

  const firstLeg = scheduleLines[0];
  const lastLeg = scheduleLines[scheduleLines.length - 1];
  const flag = firstLeg ? (URDU_MAP[f.destination.toUpperCase().replace(/\s+/g, "")] ? "🇸🇦" : "✈️") : "✈️";

  let copyBody = "";
  if (isReturn) {
    const [dep, ret] = (f.flight_details || "").split("--- RETURN ---").map(s => s.trim());
    copyBody = `*Departure:*\n${dep}\n\n*Return:*\n${ret}`;
  } else {
    copyBody = scheduleLines.join("\n\n");
  }

  const copyText = `${flag} *${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*

*${f.airline.toUpperCase()}*

${copyBody}

Baggage: *${normalizeBaggageText(f.baggage)}*

Fare: *${displayPrice}*`;

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const soldOut = (() => {
    const match = String(f.seats || "").match(/(\d+)\s+out\s+of\s+(\d+)/i);
    return !!match && parseInt(match[1], 10) === 0 && f.group_type === "self";
  })();
  const isNumericPrice = /\d/.test(displayPrice);

  const route = classifyRoute(f);
  const typeLabel = route === "DIRECT" ? "Direct" : route === "CONNECTING" ? "Connecting" : "Direct / Connecting";
  const typeClass = route === "DIRECT" ? "bg-success-soft text-success ring-success/20" : "bg-gold/10 text-gold ring-gold/25";
  const priceShown = formatFare(displayPrice);
  const priceMatch = isNumericPrice ? priceShown.match(/^([\d,]+)\s*([A-Z]{3})$/) : null;
  const onBook = () => openWhatsApp(buildBookNowText({ ...f, price_text: displayPrice }, scheduleLines));

  return (
    <article
      className="group relative overflow-hidden rounded-2xl bg-card font-sans ring-1 ring-border transition-colors duration-[var(--duration-base)] hover:bg-[#FFFDF8] lg:rounded-none lg:ring-0 lg:border-b lg:border-border lg:last:border-b-0"
      style={{ fontFeatureSettings: '"cv11", "ss01", "tnum"' }}
    >
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gold opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      <div className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 px-4 py-3.5 lg:grid-cols-[88px_minmax(0,1.4fr)_minmax(0,1.6fr)_92px_minmax(0,1.05fr)_128px_156px] lg:gap-x-4 lg:px-5 lg:py-3">
        {/* Airline */}
        <div className="flex h-11 w-[76px] items-center justify-center rounded-xl border border-border/70 bg-white px-2 shadow-[0_1px_2px_rgba(20,20,19,0.05)] lg:w-[84px]">
          <AirlineLogo name={f.airline} height={28} className="max-h-7 w-auto" />
        </div>

        {/* Route + type */}
        <div className="min-w-0">
          <h4 className="flex flex-wrap items-center gap-x-1.5 text-[14px] font-extrabold uppercase leading-tight tracking-[0.01em] text-navy">
            <span className="whitespace-nowrap">{f.origin}</span>
            <span className="text-[12px] font-bold text-gold">→</span>
            <span className="whitespace-nowrap">{f.destination}</span>
            {isReturn && (
              <>
                <span className="text-[12px] font-bold text-gold">→</span>
                <span className="whitespace-nowrap">{f.origin}</span>
              </>
            )}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[10.5px] font-semibold tracking-[0.16em] text-muted-foreground">
              {f.origin_code} – {f.destination_code}{isReturn ? ` – ${f.origin_code}` : ""}
              {f.flight_number ? ` · ${f.flight_number}` : ""}
            </span>
            <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-[2px] text-[9.5px] font-bold uppercase tracking-[0.14em] ring-1 ring-inset ${typeClass}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {isReturn ? `Return · ${typeLabel}` : typeLabel}
            </span>
          </div>
        </div>

        {/* Flight schedule: one line per leg */}
        <div className="col-span-2 min-w-0 space-y-1 border-t border-dashed border-border pt-2.5 text-[12.5px] tabular-nums text-navy lg:col-span-1 lg:border-t-0 lg:pt-0">
          {scheduleLines.length > 0 ? (
            scheduleLines.map((line, i) => {
              const inf = lineInfo(line);
              if (inf.codes.length < 2 || inf.times.length < 2) {
                return <div key={i} className="font-medium">{line}</div>;
              }
              return (
                <div key={i} className="grid grid-cols-[50px_auto_1fr] items-baseline gap-x-2.5">
                  <span className="font-bold tracking-[0.02em]">{inf.date || "—"}</span>
                  <span className="font-semibold tracking-[0.04em]">{inf.codes.join("–")}</span>
                  <span className="font-medium text-muted-foreground">{hhmm(inf.times[0])} – {hhmm(inf.times[inf.times.length - 1])}</span>
                </div>
              );
            })
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </div>

        {/* Baggage */}
        <div className="flex items-center gap-2 text-[12.5px] font-bold tabular-nums text-navy lg:justify-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:hidden">Baggage</span>
          <span className="whitespace-nowrap">{f.baggage ? normalizeBaggageText(f.baggage) : "—"}</span>
        </div>

        {/* Sector (Urdu) */}
        <div className="flex min-w-0 items-center justify-end lg:justify-center">
          <span
            className="font-urdu max-w-full overflow-hidden text-ellipsis text-[19px] leading-[2.1] !text-black lg:text-[20px]"
            lang="ur"
            dir="rtl"
            title={`${f.origin} – ${f.destination}`}
          >
            {urduName(f.origin, f.origin_code)} {urduName(f.destination, f.destination_code)}{isReturn ? ` ${urduName(f.origin, f.origin_code)}` : ""}
            {isReturn && <span className="ms-1 text-[11px] font-bold text-gold">(عمرہ)</span>}
          </span>
        </div>

        {/* Fare */}
        <div className="col-span-2 flex items-center justify-between gap-2 border-t border-border pt-2.5 lg:col-span-1 lg:flex-col lg:items-end lg:justify-center lg:gap-1 lg:border-t-0 lg:pt-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:hidden">Group fare</span>
          <div className="flex items-center gap-2 lg:flex-col lg:items-end lg:gap-1">
            {priceMatch ? (
              <div className="whitespace-nowrap text-right leading-none" title={displayPrice}>
                <span className="text-[18px] font-extrabold tracking-[-0.01em] text-navy">{priceMatch[1]}</span>
                <span className="ms-1 text-[10px] font-bold tracking-[0.14em] text-muted-foreground">{priceMatch[2]}</span>
              </div>
            ) : (
              <div className="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-navy" title={displayPrice}>{priceShown}</div>
            )}
            {soldOut && (
              <span className="rounded-full bg-gold px-2 py-[2px] text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-foreground">Sold</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="col-span-2 flex items-center justify-end gap-2 lg:col-span-1 lg:justify-center">
          <button
            type="button"
            onClick={onBook}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-[11.5px] font-bold uppercase tracking-[0.08em] text-gold-foreground shadow-[0_6px_14px_-6px_rgba(217,119,87,0.7)] transition hover:-translate-y-px hover:brightness-95 lg:flex-none lg:px-3.5 lg:py-2"
            title="Instant WhatsApp booking"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Book Now
          </button>
          <button
            type="button"
            onClick={onCopy}
            aria-label={copied ? "Copied" : "Copy fare details"}
            title={copied ? "Copied" : "Copy fare details"}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition lg:h-8 lg:w-8 ${copied ? "border-success/40 bg-success-soft text-success" : "border-border bg-white text-muted-foreground hover:border-navy/30 hover:text-navy"}`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </article>
  );
}

const ARABIC_AIRLINE: Record<string, string> = {
  FLYADEAL: "طيران أديل",
  FLYNAS: "طيران ناس",
  SAUDIA: "السعودية",
  FLYDUBAI: "فلاي دبي",
  EMIRATES: "طيران الإمارات",
  QATAR: "القطرية",
  QATARAIRWAYS: "القطرية",
  ETIHAD: "الاتحاد",
  ETIHADAIRWAYS: "الاتحاد",
  OMANAIR: "الطيران العماني",
  SALAMAIR: "طيران السلام",
  GULFAIR: "طيران الخليج",
  KUWAITAIRWAYS: "الخطوط الكويتية",
  TURKISHAIRLINES: "الخطوط التركية",
  AIRARABIA: "العربية للطيران",
  PIA: "پی آئی اے",
};

function arabicAirline(name: string) {
  if (!name) return "";
  const key = name.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return ARABIC_AIRLINE[key] ?? "";
}

function titleCase(s: string) {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}


function catCode(cat: string) {
  const codes: Record<string, string> = {
    JEDDAH: "JED", RIYADH: "RUH", MUSCAT: "MCT", UMRAH: "UMRAH", DUBAI: "DXB", MEDINA: "MED",
  };
  return codes[cat.toUpperCase()] ?? cat.slice(0, 3).toUpperCase();
}

const URDU_MAP: Record<string, string> = {
  JEDDAH: "جدہ", RIYADH: "ریاض", MUSCAT: "مسقط", UMRAH: "عمرہ", MEDINA: "مدینہ",
  MADINAH: "مدینہ", DUBAI: "دوبئی", LAHORE: "لاہور", KARACHI: "کراچی",
  ISLAMABAD: "اسلام آباد", PESHAWAR: "پشاور", MULTAN: "ملتان", QUETTA: "کوئٹہ",
  FAISALABAD: "فیصل آباد", SIALKOT: "سیالکوٹ", DAMMAM: "دمام", DOHA: "دوحہ",
  ABUDHABI: "ابوظہبی", SHARJAH: "شارجہ", BAHRAIN: "بحرین", KUWAIT: "کویت",
  ISTANBUL: "استنبول", QASSIM: "قصیم", ELQ: "قصیم",
  MCT: "مسقط", JED: "جدہ", MED: "مدینہ", KHI: "کراچی", LHE: "لاہور",
  ISB: "اسلام آباد", PEW: "پشاور", MUX: "ملتان", UET: "کوئٹہ", LYP: "فیصل آباد",
  SKT: "سیالکوٹ", DMM: "دمام", DOH: "دوحہ", AUH: "ابوظہبی", SHJ: "شارجہ",
  BAH: "بحرین", KWI: "کویت", IST: "استنبول", RUH: "ریاض", DXB: "دوبئی",
};

export function urduName(name: string, code?: string) {
  if (code) {
    const codeKey = code.toUpperCase().trim();
    if (URDU_MAP[codeKey]) return URDU_MAP[codeKey];
  }
  if (!name) return "";
  const key = name.toUpperCase().replace(/\s+/g, "");
  return URDU_MAP[key] ?? URDU_MAP[name.toUpperCase()] ?? name;
}

const KAABA = "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1920&q=80"; // High-quality Kaaba
const NABAWI = "https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=1920&q=80"; // High-quality Madinah Mosque
const KAABA_HERO = "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1920&q=80";



const SERVICE_IMAGE_RULES: Array<[RegExp, string]> = [
  [/umrah|makkah|mecca|hajj|ziarat/i, KAABA_HERO],
  [/madinah|medina|nabawi/i, NABAWI],
  [/visa|passport|appointment|navttc|embass/i, "https://images.unsplash.com/photo-1569503689347-cddac6ba64f5?auto=format&fit=crop&w=800&q=80"],
  [/void|dummy|itinerary/i, "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80"],
  [/discount|voucher|deal|offer|promo/i, "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80"],
  [/hotel|stay|accommodation/i, "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"],
  [/tour|holiday|package|vacation/i, "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"],
  [/transfer|transport|car/i, "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=800&q=80"],
  [/insurance/i, "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=800&q=80"],
  [/group|fare|ticket|flight|airline/i, "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80"],
];
const SERVICE_DEFAULT_IMAGE = "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80";
export function serviceImageFor(label: string): string {
  for (const [rx, url] of SERVICE_IMAGE_RULES) if (rx.test(label)) return url;
  return SERVICE_DEFAULT_IMAGE;
}

const DESTINATION_IMAGES: Record<string, string> = {
  JEDDAH: "https://images.unsplash.com/photo-1541336318489-083b9d27064d?auto=format&fit=crop&w=1920&q=80", // High-quality Jeddah Corniche/Cityscape landmark
  MAKKAH: KAABA_HERO,
  MECCA: KAABA_HERO,
  UMRAH: KAABA_HERO,
  MEDINA: NABAWI,
  MADINAH: NABAWI,
  RIYADH: "https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=1920&q=80",
  DAMMAM: "https://images.unsplash.com/photo-1627932681534-1f5927c3e742?auto=format&fit=crop&w=1920&q=80",
  MUSCAT: "https://images.unsplash.com/photo-1549468057-5b7fa1a41d7a?auto=format&fit=crop&w=1920&q=80",
  DUBAI: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1920&q=80",
  ABUDHABI: "https://images.unsplash.com/photo-1580674684081-7617fbf3d745?auto=format&fit=crop&w=1920&q=80",
  "ABU DHABI": "https://images.unsplash.com/photo-1580674684081-7617fbf3d745?auto=format&fit=crop&w=1920&q=80",
  SHARJAH: "https://images.unsplash.com/photo-1606552467727-414edce6c2ca?auto=format&fit=crop&w=1920&q=80",
  DOHA: "https://images.unsplash.com/photo-1594913785162-e6785b49dea3?auto=format&fit=crop&w=1920&q=80",
  KUWAIT: "https://images.unsplash.com/photo-1560935579-24b553c306d9?auto=format&fit=crop&w=1920&q=80",
  BAHRAIN: "https://images.unsplash.com/photo-1548777123-e216912df7d8?auto=format&fit=crop&w=1920&q=80",
  MANAMA: "https://images.unsplash.com/photo-1548777123-e216912df7d8?auto=format&fit=crop&w=1920&q=80",
  ISTANBUL: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1920&q=80",
  KARACHI: "https://images.unsplash.com/photo-1601758178553-7b960c92fba1?auto=format&fit=crop&w=1920&q=80",
  LAHORE: "https://images.unsplash.com/photo-1590483861877-c990cc765e9f?auto=format&fit=crop&w=1920&q=80",
  ISLAMABAD: "https://images.unsplash.com/photo-1603588231599-272ec2201d4a?auto=format&fit=crop&w=1920&q=80",
};



export const DESTINATION_FALLBACK = KAABA_HERO;



export function destinationImage(name: string) {
  if (!name) return DESTINATION_IMAGES.JEDDAH;
  const key = name.toUpperCase().replace(/\s+/g, "");
  return DESTINATION_IMAGES[key] ?? DESTINATION_FALLBACK;
}

// Airline-branded aircraft photography — shown in the hero when a fare's airline matches.
const AIRLINE_IMAGES: Record<string, string> = {
  SALAMAIR: "/__l5e/assets-v1/c3af1936-874e-44c8-b4fd-d5839ae4e6e3/al-salamair.jpg",
  FLYNAS: "/__l5e/assets-v1/cf9f824f-ebe0-43b8-ad9c-3698cf3e7e30/al-flynas.jpg",
  FLYADEAL: "/__l5e/assets-v1/07d8badd-ca1e-4a8e-9573-9855679f6088/al-flyadeal.jpg",
  SAUDIA: "/__l5e/assets-v1/15419c0e-52be-4beb-b354-8f9dff23d689/al-saudia.jpg",
  SAUDIARABIANAIRLINES: "/__l5e/assets-v1/15419c0e-52be-4beb-b354-8f9dff23d689/al-saudia.jpg",
  PIA: "/__l5e/assets-v1/65747335-4a2b-4ac3-bf3c-118b4ab72352/al-pia.jpg",
  PAKISTANINTERNATIONAL: "/__l5e/assets-v1/65747335-4a2b-4ac3-bf3c-118b4ab72352/al-pia.jpg",
  PAKISTANINTERNATIONALAIRLINES: "/__l5e/assets-v1/65747335-4a2b-4ac3-bf3c-118b4ab72352/al-pia.jpg",
  EMIRATES: "/__l5e/assets-v1/1cce554f-16c2-4c8c-a3e7-7692676042c6/al-emirates.jpg",
  ETIHAD: "/__l5e/assets-v1/a1254ee9-ba8c-424a-9d6a-b210ada95fa0/al-etihad.jpg",
  ETIHADAIRWAYS: "/__l5e/assets-v1/a1254ee9-ba8c-424a-9d6a-b210ada95fa0/al-etihad.jpg",
  QATAR: "/__l5e/assets-v1/8e23bf25-7b02-4bf1-8315-c1fe2a1a0e6e/al-qatar.jpg",
  QATARAIRWAYS: "/__l5e/assets-v1/8e23bf25-7b02-4bf1-8315-c1fe2a1a0e6e/al-qatar.jpg",
  AIRARABIA: "/__l5e/assets-v1/401d7687-cd31-420d-82bc-1150451f9205/al-airarabia.jpg",
  FLYDUBAI: "/__l5e/assets-v1/4b7e2cd9-fb3d-45d4-be96-d1d961599a54/al-flydubai.jpg",
  OMAN: "/__l5e/assets-v1/7bdb8b5e-d5ec-4a95-a187-f9d1420ca79f/al-omanair.jpg",
  OMANAIR: "/__l5e/assets-v1/7bdb8b5e-d5ec-4a95-a187-f9d1420ca79f/al-omanair.jpg",
  GULF: "/__l5e/assets-v1/0360e3f0-60db-4bec-b2ae-15c99a2efefb/al-gulfair.jpg",
  GULFAIR: "/__l5e/assets-v1/0360e3f0-60db-4bec-b2ae-15c99a2efefb/al-gulfair.jpg",
  KUWAITAIRWAYS: "/__l5e/assets-v1/15f7feda-47bb-4f3d-a1d7-6dc1a66bedbe/al-kuwaitairways.jpg",
  TURKISH: "/__l5e/assets-v1/675fa88d-0df8-4137-bc24-d1738f8333a1/al-turkish.jpg",
  TURKISHAIRLINES: "/__l5e/assets-v1/675fa88d-0df8-4137-bc24-d1738f8333a1/al-turkish.jpg",
  JAZEERA: "/__l5e/assets-v1/6af0da41-5603-476c-aff9-cbe6a6bfcd98/al-jazeera.jpg",
  JAZEERAAIRWAYS: "/__l5e/assets-v1/6af0da41-5603-476c-aff9-cbe6a6bfcd98/al-jazeera.jpg",
  AIRBLUE: "/__l5e/assets-v1/b4f483bb-4731-42cc-9b5a-677e4481ecd1/al-airblue.jpg",
  AIRSIAL: "/__l5e/assets-v1/59c9f5fd-d013-4412-927d-0b70b8184aac/al-airsial.jpg",
  SERENE: "/__l5e/assets-v1/f101ffbc-56b2-41fa-870c-dfe5fb9f7555/al-sereneair.jpg",
  SEREINAIR: "/__l5e/assets-v1/f101ffbc-56b2-41fa-870c-dfe5fb9f7555/al-sereneair.jpg",
  SERENEAIR: "/__l5e/assets-v1/f101ffbc-56b2-41fa-870c-dfe5fb9f7555/al-sereneair.jpg",
};

export function airlineImage(airline: string | null | undefined): string | null {
  if (!airline) return null;
  const key = airline.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return AIRLINE_IMAGES[key] ?? null;
}

// Hero image: always show the destination landmark as the main background to satisfy "city images behind text".
export function heroImageFor(fare: { destination: string }): string {
  return destinationImage(fare.destination);
}





function GlobalAnnouncementBanner() {
  const { data: bannerData } = useQuery({
    queryKey: ["site-settings", "banner_settings"],
    queryFn: () => getBannerSettings(),
  });
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated || !bannerData?.enabled) return null;

  return (
    <div className="border-b border-gold/20 bg-navy/5">
      <AnnouncementBanner
        enabled={bannerData.enabled}
        text={bannerData.text}
        imageUrl={bannerData.imageUrl}
        linkUrl={bannerData.linkUrl}
      />
    </div>
  );
}









