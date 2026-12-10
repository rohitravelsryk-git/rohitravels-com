import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plane, Phone, MessageCircle, MapPin, Check, ShieldCheck, Headphones, Copy as CopyIcon, Luggage, Printer, Facebook, Instagram, Mail, Users, Radio, Star, Zap, Bell, ArrowUpRight } from "lucide-react";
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
const TRENDING_STYLES = ["#000000", "#E2553C"] as const;

function fareAmount(text: string | null | undefined): number | null {
  const m = (text ?? "").match(/(\d{1,3}(?:,\d{3})+|\d{3,})/);
  if (!m) return null;
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function TrendingCard({ index, city, code, count, low, onSelect }: { index: number; city: string; code: string; count: number; low: number | null; onSelect: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: Math.min(index, 7) * 0.035, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        type="button"
        onClick={onSelect}
        style={{ background: TRENDING_STYLES[index % TRENDING_STYLES.length] }}
        className="group relative flex h-48 w-full flex-col justify-between overflow-hidden rounded-xl p-5 text-left text-white shadow-md transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2"
        aria-label={`See ${count} live ${count === 1 ? "fare" : "fares"} to ${city}`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-1 select-none font-sans text-[76px] font-semibold leading-none tracking-tighter text-white/10">{code}</span>
        <div className="relative">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">Group fares to</span>
          <div className="mt-1 font-sans text-2xl font-semibold leading-tight">{titleCase(city)}</div>
        </div>
        <div className="relative flex items-end justify-between gap-3">
          {low != null ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-white/70">From PKR</span>
              <span className="font-sans text-2xl font-semibold tabular-nums leading-none">{low.toLocaleString("en-US")}</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-white/85">Fare on WhatsApp</span>
          )}
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><ArrowUpRight className="h-5 w-5" /></span>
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
  const shouldReduceMotion = useReducedMotion();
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

  // The featured Group Fare advances when the board's progress bar finishes
  // (9 seconds), and pauses while a visitor hovers or focuses the board.
  const HERO_FARE_MS = 9000;
  const [heroPaused, setHeroPaused] = useState(false);
  const nextHeroFare = () => setHeroIdx((i) => (heroFares.length ? (i + 1) % heroFares.length : 0));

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
      <section className="hero-premium hero-home-motion relative isolate overflow-hidden bg-white px-4 py-8 text-black sm:px-6 md:px-8 md:py-12">
        <motion.img
          key={hero?.destination ?? "group-fares"}
          src={hero ? heroImageFor(hero) : KAABA_HERO}
          alt=""
          aria-hidden="true"
          initial={false}
          animate={shouldReduceMotion ? { scale: 1 } : { scale: [1.02, 1.08, 1.02], x: [0, -10, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.08]"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,.96)_0%,rgba(255,255,255,.88)_55%,rgba(255,255,255,.72)_100%)]" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/90 via-white/10 to-white/70" aria-hidden="true" />
        <div className="hero-mosaic-pattern pointer-events-none absolute inset-0 opacity-0" aria-hidden="true" />
        <motion.div className="hero-ambient-glow hero-ambient-glow-one pointer-events-none absolute -left-32 top-8 h-80 w-80 rounded-full" aria-hidden="true" animate={shouldReduceMotion ? undefined : { x: [0, 14, 0], y: [0, -9, 0], scale: [1, 1.06, 1] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="hero-ambient-glow hero-ambient-glow-two pointer-events-none absolute -right-24 top-20 h-96 w-96 rounded-full" aria-hidden="true" animate={shouldReduceMotion ? undefined : { x: [0, -12, 0], y: [0, 12, 0], scale: [1, 1.04, 1] }} transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }} />
        <div className="hero-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3" aria-hidden="true" />
        <div className="hero-flight-line pointer-events-none absolute left-[8%] right-[8%] top-[43%] hidden h-px md:block" aria-hidden="true" />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[38%] z-[1] hidden text-[#E2553C] md:block"
          animate={shouldReduceMotion ? undefined : { x: ["-5vw", "105vw"], y: [0, -14, 0] }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        >
          <Plane className="h-5 w-5 rotate-12 drop-shadow-[0_2px_6px_rgba(226,85,60,.25)]" />
        </motion.div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-[1fr_1.05fr] lg:gap-16">
          <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.08 } } }} className="relative text-left">
            <motion.div variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } }} className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 border border-[#E2553C]/30 bg-white/85 px-3 py-1.5 text-[11px] font-semibold tracking-[0.04em] text-[#E2553C] backdrop-blur-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#E2553C]/70" /> Live group fares
              </div>
              <Heading level={1} className="max-w-2xl text-4xl font-bold !normal-case leading-[1.08] tracking-[-.035em] !text-black sm:text-5xl lg:text-[56px]">
                Your journey. <span className="text-[#E2553C]">Our best</span> group fares.
              </Heading>
              <Text variant="small" className="mt-5 max-w-xl text-sm leading-relaxed !text-black/70 sm:text-base">
                Discover live airline group fares, current flight schedules and direct WhatsApp booking from Rohi Travels.
              </Text>
              {hero && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={hero.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.35 }}
                    className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium !text-black/85"
                  >
                    <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[#E2553C]" /> {hero.origin.toUpperCase()} <span className="text-[#E2553C]">→</span> {hero.destination.toUpperCase()}</span>
                    <span className="font-urdu text-lg" lang="ur" dir="rtl">{urduName(hero.origin, hero.origin_code)} {urduName(hero.destination, hero.destination_code)}</span>
                  </motion.div>
                </AnimatePresence>
              )}
            </motion.div>
            <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.6 } } }} className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="!normal-case rounded-sm bg-[#E2553C] text-white hover:bg-[#C94B35]"><a href="#live-fares">Explore live fares <ArrowUpRight className="ml-1 h-4 w-4" /></a></Button>
              {!psfData?.registrationHidden && <Button asChild size="lg" variant="outline" className="!normal-case rounded-sm border-[#E2553C]/50 bg-white text-black hover:bg-[#E2553C]/10"><Link to="/agent/register">Register your agency</Link></Button>}
            </motion.div>
          </motion.div>

          {/* Right: dark live board — one real fare at a time, auto-rotating */}
          {hero && (
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full"
            >
              <motion.div
                animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 6, delay: 1.2, repeat: Infinity, ease: "easeInOut" }}
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                onFocusCapture={() => setHeroPaused(true)}
                onBlurCapture={() => setHeroPaused(false)}
                className="relative mx-auto w-full max-w-xl overflow-hidden rounded-[26px] bg-[#141413] p-3 text-[#FAF9F5] shadow-[0_40px_80px_-30px_rgba(20,20,19,.55)] sm:p-4"
              >
                <style>{`@keyframes heroFareProgress{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
                {/* Header */}
                <div className="mb-3 flex items-center justify-between px-1 pt-1">
                  <span className="inline-flex items-center gap-2.5 text-xs font-bold tracking-[0.04em] text-[#F0A487]">
                    <span className="relative flex h-2 w-2">
                      {!shouldReduceMotion && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ade80] opacity-70" />}
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ade80]" />
                    </span>
                    Live fares
                  </span>
                  <span className="text-[12px] tabular-nums text-[#a8a29e]">
                    {heroPaused && heroFares.length > 1 ? "Paused" : isFetching ? "Updating…" : `${heroIdx + 1} / ${heroFares.length}`}
                  </span>
                </div>

                <div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={hero.id}
                      initial="hidden"
                      animate="show"
                      exit="leave"
                      variants={{
                        hidden: { opacity: shouldReduceMotion ? 0 : 1 },
                        show: { opacity: 1, transition: { duration: 0.6, staggerChildren: shouldReduceMotion ? 0 : 0.18 } },
                        leave: { opacity: 0, y: shouldReduceMotion ? 0 : -6, transition: { duration: 0.55, ease: "easeInOut" } },
                      }}
                    >
                      {/* Red fare row */}
                      <motion.button
                        type="button"
                        onClick={() => openWhatsApp(buildBookNowText(hero, heroLines))}
                        aria-label={`Book ${hero.origin} to ${hero.destination} with ${hero.airline} on WhatsApp`}
                        variants={{
                          hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0.4, clipPath: "inset(0 100% 0 0 round 16px)" },
                          show: { opacity: 1, clipPath: "inset(0 0% 0 0 round 16px)", transition: { duration: 1.1, ease: [0.65, 0, 0.35, 1] } },
                        }}
                        className="relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl bg-[#E2553C] px-3.5 py-3 text-left text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0A487]"
                      >
                        <motion.span
                          initial={shouldReduceMotion ? false : { scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.7, delay: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
                          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#FAF9F5] p-1.5">
                          <AirlineLogo name={hero.airline} height={24} className="max-h-6 w-auto" />
                        </motion.span>
                        <motion.span initial={shouldReduceMotion ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.7, ease: "easeOut" }} className="min-w-0 flex-1">
                          <span className="block truncate text-[17px] font-bold">
                            {hero.origin_code || hero.origin} <span className="opacity-80">→</span> {hero.destination_code || hero.destination}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-[#fde4da]">
                            {[hero.airline, classifyRoute(hero) === "DIRECT" ? "Direct" : classifyRoute(hero) === "CONNECTING" ? "Connecting" : "", normalizeBaggageText(hero.baggage)].filter(Boolean).join(" · ")}
                          </span>
                        </motion.span>
                        <motion.span initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, delay: 0.95, ease: "easeOut" }} className="font-urdu shrink-0 text-2xl leading-[1.6] sm:text-[30px]" lang="ur" dir="rtl">
                          {urduName(hero.origin, hero.origin_code)} {urduName(hero.destination, hero.destination_code)}
                        </motion.span>
                      </motion.button>

                      {/* White featured fare panel */}
                      <motion.div
                        variants={{ hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, delay: shouldReduceMotion ? 0 : 0.35, ease: [0.16, 1, 0.3, 1], staggerChildren: shouldReduceMotion ? 0 : 0.2, delayChildren: shouldReduceMotion ? 0 : 0.6 } } }}
                        className="mt-3 rounded-xl bg-white p-4 text-black sm:p-5"
                      >
                        <motion.div variants={{ hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } } }} className="flex items-start justify-between gap-3 border-b border-border pb-3">
                          <div className="min-w-0">
                            <Text variant="small" className="text-xs font-medium text-[#666] leading-[normal]">Featured live fare</Text>
                            <Text variant="body" className="mt-1 font-sans text-[22px] font-semibold uppercase leading-[1.1] tracking-[-0.02em] !text-black sm:text-[26px]">{hero.origin} <span className="text-[#E2553C]">→</span> {hero.destination}</Text>
                            {hero.airline && (
                              <div className="mt-2 flex items-center gap-3">
                                <span className="flex h-8 min-w-[64px] max-w-[96px] shrink-0 items-center justify-center">
                                  <AirlineLogo name={hero.airline} height={26} className="max-h-6 w-auto" />
                                </span>
                                <span className="truncate text-[11px] font-semibold tracking-wide text-[#444]">{hero.airline}</span>
                              </div>
                            )}
                          </div>
                          <span className="shrink-0 pt-5 text-xs font-semibold text-[#555]">{classifyRoute(hero) === "DIRECT" ? "Direct" : classifyRoute(hero) === "CONNECTING" ? "Connecting" : "Direct / Connecting"}</span>
                        </motion.div>
                        <motion.div variants={{ hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } } }} className="space-y-2.5 border-b border-border py-3 text-sm">
                          <div>
                            <Text variant="small" className="text-xs text-[#777] leading-[normal]">Flight details</Text>
                            <div className="mt-1 space-y-0.5 font-sans tabular-nums text-[15px] font-medium uppercase leading-snug tracking-wide">
                              {heroLines.map((line, i) => (
                                <motion.div key={line} initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 1.2 + i * 0.22, ease: "easeOut" }}>
                                  <Text variant="body" className="text-[inherit] leading-[inherit] !text-black">{line}</Text>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                          <div><Text variant="small" className="text-xs text-[#777] leading-[normal]">Baggage</Text><Text variant="body" className="mt-0.5 font-semibold !text-black leading-[normal]">{normalizeBaggageText(hero.baggage) || "Included"}</Text></div>
                        </motion.div>
                        <motion.div variants={{ hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } } }} className="flex flex-wrap items-end justify-between gap-3 pt-3">
                          <div>
                            <Text variant="small" className="text-xs text-[#777] leading-[normal]">Current fare</Text>
                            <motion.div
                              initial={shouldReduceMotion ? false : { scale: 0.96, color: "#E2553C" }}
                              animate={{ scale: 1, color: "#000000" }}
                              transition={{ duration: 1.4, delay: 1.9, ease: "easeOut" }}
                              className="mt-0.5 w-fit origin-left text-lg font-bold uppercase leading-[normal]"
                            >
                              {formatFare(applyCommission(hero.price_text, commission))}
                            </motion.div>
                            <motion.button
                              type="button"
                              whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                              onClick={() => openWhatsApp(buildBookNowText(hero, heroLines))}
                              className="mt-3 inline-flex items-center gap-1.5 rounded-sm bg-[#E2553C] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(226,85,60,.18)] transition-colors hover:bg-[#C94B35]"
                            >
                              Book this fare <ArrowUpRight className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void onHeroCopy(buildHeroCopyText(hero, heroLines))}
                            title="Copy this fare in WhatsApp format"
                            className="shrink-0 !normal-case"
                          >
                            <CopyIcon className="h-3.5 w-3.5" /> {heroCopied ? "Copied" : "Copy fare"}
                          </Button>
                        </motion.div>
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {heroFares.length > 1 && (
                  <div className="mt-3 flex items-center gap-3 px-1 pb-0.5">
                    <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-[#2a2522]">
                      <div
                        key={hero.id}
                        className="absolute inset-0 origin-left rounded-full bg-[#F0A487]"
                        style={{ animation: `heroFareProgress ${HERO_FARE_MS}ms linear forwards`, animationPlayState: heroPaused ? "paused" : "running" }}
                        onAnimationEnd={nextHeroFare}
                      />
                    </div>
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose fare">
                      {heroFares.slice(0, 8).map((f, i) => (
                        <button
                          key={f.id}
                          type="button"
                          role="tab"
                          aria-selected={i === heroIdx}
                          aria-label={`Show fare ${i + 1}`}
                          onClick={() => setHeroIdx(i)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${i === heroIdx ? "w-4 bg-[#F0A487]" : "w-1.5 bg-[#57534e] hover:bg-[#a8a29e]"}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </div>

      </section>




      {/* Airline logos — clean, unboxed ticker */}
      <section id="airline-partners" aria-label="Airline logos" className="scroll-mt-24 relative flex min-h-[88px] items-center overflow-hidden bg-transparent py-3 sm:min-h-[96px]">
        <div className="group relative mx-auto flex h-full w-full max-w-7xl items-center overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
          <div className="flex w-max items-center gap-5 py-2 animate-[marquee-x_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[...PARTNER_AIRLINES, ...PARTNER_AIRLINES].map((a, i) => (
              <div key={`${a.name}-${i}`} aria-hidden={i >= PARTNER_AIRLINES.length} className="flex h-16 shrink-0 items-center justify-center">
                <span className="flex h-16 w-[132px] items-center justify-center px-3">
                  <img src={a.src} alt={i < PARTNER_AIRLINES.length ? a.name : ""} loading="lazy" decoding="async" className="block max-h-10 max-w-full object-contain object-center" />
                </span>
              </div>
            ))}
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
        return (
      <section id="trending-destinations" className="mt-12 scroll-mt-24 bg-[#F7F7F7] py-14">
        <div className="mx-auto max-w-7xl px-4">
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Text variant="small" className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E2553C] leading-[normal]">Live group fares</Text>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-2">
                <Heading level={2} className="font-sans text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#111111] md:text-[36px]">Trending Destinations</Heading>
                <span className="inline-flex items-center rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold tabular-nums text-black/70">{fares.length} live fares</span>
              </div>
            </div>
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
            <Text variant="small" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#E2553C] leading-[normal]">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E2553C] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#E2553C]" /></span>
              Live now
            </Text>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <Heading level={2} className="font-sans text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#111111] md:text-[36px]">
                {activeCat === "ALL" ? "All Live Fares" : titleCase(activeCat)}
              </Heading>
              <span className="rounded-full bg-[#000000] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
                {faresUnavailable ? "temporarily unavailable" : `${filtered.length} ${filtered.length === 1 ? "result" : "results"}`}
              </span>
            </div>
          </div>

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
        <div className={`mt-6 ${filtered.length > 0 ? "xl:overflow-hidden xl:rounded-[20px] xl:bg-card xl:shadow-[0_1px_2px_rgba(0,0,0,0.04),0_18px_40px_-18px_rgba(0,0,0,0.18)] xl:ring-1 xl:ring-black/[0.06]" : ""}`}>
        {filtered.length > 0 && (
          <div className="hidden bg-navy text-navy-foreground xl:block">
            <div className="grid xl:grid-cols-[112px_minmax(0,1.4fr)_minmax(0,1.8fr)_92px_minmax(0,0.95fr)_124px_168px] items-center gap-x-6 px-7 py-4 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">
              <span className="text-center">Airline</span>
              <span className="text-center">Route</span>
              <span className="text-center">Flight Schedule</span>
              <span className="text-center">Baggage</span>
              <span className="text-center">Sector</span>
              <span className="text-center">Fare</span>
              <span className="text-center">Actions</span>
            </div>
            <div className="h-[2px] bg-gradient-to-r from-gold via-gold to-gold/30" aria-hidden="true" />
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-1 xl:gap-0">
          {filtered.map((f, i) => (
            <div key={f.id} className="animate-premium-fade-up xl:border-b xl:border-black/[0.06] xl:last:border-b-0" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}>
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
        </div>
      </section>
      </main>

      {/* Our Services — rotating marquee */}
      {services.length > 0 && (
        <section id="our-services" className="bg-gradient-to-b from-secondary/40 via-white to-secondary/40 py-16 mb-12 md:mb-16 animate-premium-fade-up">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-8 text-center">
              <Text variant="small" className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold leading-[normal]">What we offer</Text>
              <Heading level={2} className="mt-1 font-sans text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#111111] md:text-[36px]">Our Services</Heading>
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
      className="group relative h-full overflow-hidden rounded-[18px] bg-card font-sans shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-16px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.07] transition-all duration-[var(--duration-base)] hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(0,0,0,0.04),0_18px_36px_-18px_rgba(0,0,0,0.25)] xl:rounded-none xl:bg-transparent xl:shadow-none xl:ring-0 xl:hover:translate-y-0 xl:hover:bg-[#FCF7F5] xl:hover:shadow-none"
      style={{ fontFeatureSettings: '"cv11", "ss01", "tnum"' }}
    >
      <span className="pointer-events-none absolute inset-y-0 left-0 hidden w-[3px] bg-gold opacity-0 transition-opacity group-hover:opacity-100 xl:block" aria-hidden="true" />
      <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-4 p-5 xl:grid-cols-[112px_minmax(0,1.4fr)_minmax(0,1.8fr)_92px_minmax(0,0.95fr)_124px_168px] xl:gap-x-6 xl:px-7 xl:py-5">
        {/* Airline */}
        <div className="order-1 min-w-0 xl:order-none">
          <div className="flex h-12 w-full items-center justify-center rounded-xl bg-white px-2 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <AirlineLogo name={f.airline} height={30} className="max-h-[30px] w-auto" />
          </div>
          <div className="mt-2 hidden truncate text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-black/45 xl:block" title={f.airline}>{f.airline}</div>
        </div>

        {/* Route + type */}
        <div className="order-2 min-w-0 xl:order-none">
          <h4 className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px] font-bold uppercase leading-tight tracking-[0.005em] text-navy">
            <span className="whitespace-nowrap">{f.origin}</span>
            <span className="whitespace-nowrap"><span className="me-1.5 text-[12px] font-bold text-gold" aria-hidden="true">→</span>{f.destination}</span>
            {isReturn && (
              <span className="whitespace-nowrap"><span className="me-1.5 text-[12px] font-bold text-gold" aria-hidden="true">→</span>{f.origin}</span>
            )}
          </h4>
          <div className="mt-1 text-[10.5px] font-medium tracking-[0.14em] text-black/45">
            {f.origin_code} · {f.destination_code}{isReturn ? ` · ${f.origin_code}` : ""}
            {f.flight_number && <span className="whitespace-nowrap">{`  |  ${f.flight_number}`}</span>}
          </div>
          <span className={`mt-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[9.5px] font-bold uppercase tracking-[0.14em] ring-1 ring-inset ${typeClass}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {isReturn ? `Return · ${typeLabel}` : typeLabel}
          </span>
        </div>

        {/* Fare (top-right on cards, own column in the table) */}
        <div className="order-3 flex flex-col items-end justify-center text-right xl:order-6">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-black/40">Group fare</span>
          {priceMatch ? (
            <div className="mt-1 whitespace-nowrap leading-none" title={displayPrice}>
              <span className="text-[21px] font-extrabold tracking-[-0.02em] text-navy xl:text-[22px]">{priceMatch[1]}</span>
              <span className="ms-1 text-[10px] font-bold tracking-[0.14em] text-gold">{priceMatch[2]}</span>
            </div>
          ) : (
            <div className="mt-1 max-w-[124px] truncate text-[11px] font-bold uppercase tracking-[0.12em] text-navy" title={displayPrice}>{priceShown}</div>
          )}
          {soldOut && (
            <span className="mt-1.5 rounded-full bg-navy px-2 py-[2px] text-[9px] font-extrabold uppercase tracking-[0.16em] text-white">Sold out</span>
          )}
        </div>

        {/* Flight schedule: one timeline per leg */}
        <div className="order-4 col-span-3 min-w-0 space-y-2.5 rounded-xl bg-[#FAFAFA] p-3 tabular-nums text-navy ring-1 ring-black/[0.04] xl:order-3 xl:col-span-1 xl:space-y-2 xl:bg-transparent xl:p-0 xl:ring-0">
          {scheduleLines.length > 0 ? (
            scheduleLines.map((line, i) => {
              const inf = lineInfo(line);
              if (inf.codes.length < 2 || inf.times.length < 2) {
                return <div key={i} className="text-[12.5px] font-medium">{line}</div>;
              }
              const from = inf.codes[0];
              const to = inf.codes[inf.codes.length - 1];
              const via = inf.codes.slice(1, -1);
              return (
                <div key={i} className="grid grid-cols-[50px_auto_minmax(28px,1fr)_auto] items-center gap-x-3">
                  <span className="inline-flex justify-center rounded-md bg-white px-1 py-[3px] text-[10.5px] font-bold uppercase tracking-[0.04em] text-navy ring-1 ring-black/[0.08] xl:bg-[#F5F5F5] xl:ring-0">{inf.date || "—"}</span>
                  <span className="flex flex-col leading-none">
                    <span className="text-[14px] font-bold tracking-[-0.01em]">{hhmm(inf.times[0])}</span>
                    <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-black/45">{from}</span>
                  </span>
                  <span className="relative flex items-center" aria-hidden="true">
                    <span className="h-px w-full border-t border-dashed border-black/20" />
                    <Plane className="absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-transparent text-gold" />
                    {via.length > 0 && <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold tracking-[0.1em] text-black/40">via {via.join(", ")}</span>}
                  </span>
                  <span className="flex flex-col items-end leading-none">
                    <span className="text-[14px] font-bold tracking-[-0.01em]">{hhmm(inf.times[inf.times.length - 1])}</span>
                    <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-black/45">{to}</span>
                  </span>
                </div>
              );
            })
          ) : (
            <span className="text-black/40">—</span>
          )}
        </div>

        {/* Baggage */}
        <div className="order-5 col-span-2 flex items-center xl:order-4 xl:col-span-1 xl:justify-center">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F5F5F5] px-2.5 py-1.5 text-[12px] font-bold tabular-nums text-navy">
            <Luggage className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            {f.baggage ? normalizeBaggageText(f.baggage) : "—"}
          </span>
        </div>

        {/* Sector (Urdu) */}
        <div className="order-6 flex min-w-0 items-center justify-end xl:order-5 xl:justify-center">
          <span
            className="font-urdu max-w-full flex-wrap text-[19px] leading-[2.1] !text-black xl:!whitespace-normal xl:text-center xl:text-[19px] xl:leading-[2]"
            lang="ur"
            dir="rtl"
            title={`${f.origin} – ${f.destination}`}
          >
            {urduName(f.origin, f.origin_code)} {urduName(f.destination, f.destination_code)}{isReturn ? ` ${urduName(f.origin, f.origin_code)}` : ""}
            {isReturn && <span className="ms-1 text-[11px] font-bold text-gold">(عمرہ)</span>}
          </span>
        </div>

        {/* Actions */}
        <div className="order-7 col-span-3 flex items-center gap-2 border-t border-black/[0.06] pt-4 xl:col-span-1 xl:justify-center xl:border-t-0 xl:pt-0">
          <button
            type="button"
            onClick={onBook}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gold px-5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-gold-foreground shadow-[0_8px_18px_-8px_rgba(226,85,60,0.75)] transition hover:-translate-y-px hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 xl:h-10 xl:flex-none xl:px-4"
            title="Instant WhatsApp booking"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Book Now
          </button>
          <button
            type="button"
            onClick={onCopy}
            aria-label={copied ? "Copied" : "Copy fare details"}
            title={copied ? "Copied" : "Copy fare details"}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold xl:h-10 xl:w-10 ${copied ? "bg-success-soft text-success ring-success/40" : "bg-white text-black/55 ring-black/10 hover:text-navy hover:ring-black/25"}`}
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









