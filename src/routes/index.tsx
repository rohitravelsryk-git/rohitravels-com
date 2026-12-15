import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Phone, MessageCircle, MapPin, Check, ShieldCheck, Headphones, Copy as CopyIcon, Luggage, Printer, Facebook, Instagram, Mail, Users, Radio, Star, Zap, Bell, ArrowUpRight, Plane } from "lucide-react";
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

function fareAmount(text: string | null | undefined): number | null {
  const m = (text ?? "").match(/(\d{1,3}(?:,\d{3})+|\d{3,})/);
  if (!m) return null;
  const n = parseInt(m[1].replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function TrendingCard({ index, city, code, count, low, onSelect }: { index: number; city: string; code: string; count: number; low: number | null; onSelect: () => void }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        type="button"
        onClick={onSelect}
        className="group relative flex h-48 w-full flex-col justify-between overflow-hidden rounded-2xl border border-black/5 bg-black p-5 text-left text-white shadow-[0_8px_24px_rgba(0,0,0,0.10)] transition-[transform,box-shadow] duration-300 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(0,0,0,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2 sm:h-52"
        aria-label={`See ${count} live ${count === 1 ? "fare" : "fares"} to ${city}`}
      >
        <img
          src={destinationImage(city)}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const el = e.currentTarget;
            if (!el.src.endsWith("/assets/agent-airplane-hero.jpg")) el.src = "/assets/agent-airplane-hero.jpg";
          }}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.03]"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
        <span aria-hidden="true" className="absolute inset-0 bg-[#E2553C]/10 mix-blend-multiply" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-1 select-none font-sans text-[76px] font-semibold leading-none tracking-tighter text-white/15">{code}</span>
        <div className="relative z-10">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80">Group fares to</span>
          <div className="mt-1 font-sans text-2xl font-semibold leading-tight">{titleCase(city)}</div>
          <span className="mt-1.5 inline-flex rounded-full border border-white/25 bg-black/20 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
            {count} live {count === 1 ? "fare" : "fares"}
          </span>
        </div>
        <div className="relative z-10 flex items-end justify-between gap-3">
          {low != null ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-white/80">From PKR</span>
              <span className="font-sans text-2xl font-semibold tabular-nums leading-none">{low.toLocaleString("en-US")}</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-white/90">Fare on WhatsApp</span>
          )}
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E2553C] text-white shadow-md transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </span>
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
  const navigate = useNavigate();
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
    let body = lines.join("\n");
    if (isReturn) {
      const [dep, ret] = (f.flight_details || "").split("--- RETURN ---").map(s => s.trim());
      body = `*Departure:*\n${dep}\n\n*Return:*\n${ret}`;
    }
    const baggage = normalizeBaggageText(f.baggage) || "Included";
    const fare = applyCommission(f.price_text, psfData?.psf ?? 0).trim() || "FARE ON WHATSAPP";
    return `*${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*

*${f.airline.toUpperCase()}*

${body}

Baggage: *${baggage}*

Fare: *${fare}*`;
  };

  // Hero schedule rows and the WhatsApp-ready copy both come from the same
  // list, so what an agent copies is exactly what the card shows.
  const heroScheduleLines = (f: Fare) => cleanFlightLines(f).slice(0, 3).map(formatScheduleLine);
  const buildHeroCopyText = (f: Fare, lines: string[]) => {
    const baggage = normalizeBaggageText(f.baggage) || "Included";
    const fare = applyCommission(f.price_text, commission).trim() || "FARE ON WHATSAPP";
    return [
      `*${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*`,
      "",
      `*${f.airline.toUpperCase()}*`,
      "",
      lines.join("\n"),
      "",
      `Baggage: *${baggage}*`,
      "",
      `Fare: *${fare}*`,
    ].join("\n");
  };
  // Hero spotlights Group Fares only — the ones agents can book as a block,
  // managed via the Group Fares fields in the admin panel.
  const heroFares = useMemo(
    () => fares.filter((f) => f.group_type === "self" || f.group_type === "party"),
    [fares]
  );

  // Automatically rotate through every published group fare. The interval is
  // restarted when the live fare list changes, so newly added fares join the
  // rotation without requiring a page refresh.
  useEffect(() => {
    if (heroFares.length <= 1) {
      setHeroIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIdx((current) => (current + 1) % heroFares.length);
    }, 6500);
    return () => window.clearInterval(timer);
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

    <div className="min-h-screen bg-white">
      {/* Latest updates notification is mounted globally in __root via <GlobalAnnouncement /> */}

      
      <GlobalAnnouncementBanner />



      {/* Latest Updates notification is mounted globally in __root via <GlobalAnnouncement /> */}



      {/* Hero — editorial travel brand layout; live fare data and booking actions remain dynamic. */}
      <section
        className="hero hero-premium hero-home-motion relative isolate overflow-hidden bg-[#F3F0E6] px-4 py-8 text-[#111210] sm:px-6 sm:py-10 md:px-8 lg:py-12"
        data-enter="on"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#E2553C]/[0.055] blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -left-28 h-[26rem] w-[26rem] rounded-full bg-white/80 blur-3xl" />

        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg className="absolute right-[-8%] top-[4%] h-[58%] w-[72%] max-w-[980px] opacity-70" viewBox="0 0 900 360" fill="none">
            <motion.path
              d="M18 280 C190 48 350 70 470 190 S720 320 882 58"
              stroke="#E2553C"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray="5 10"
              initial={false}
              animate={shouldReduceMotion ? { opacity: 0.22 } : { opacity: [0.16, 0.42, 0.16], pathLength: [0.72, 1, 0.72] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.circle
              r="4.5"
              fill="#E2553C"
              animate={shouldReduceMotion ? { cx: 470, cy: 190 } : { cx: [18, 240, 470, 680, 882], cy: [280, 70, 190, 286, 58] }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            />
          </svg>
          {!shouldReduceMotion && (
            <motion.div
              className="absolute right-[8%] top-[13%] text-[#E2553C]/65"
              animate={{ x: [0, -34, -72, -110], y: [0, 28, 8, -18], rotate: [-8, -3, -8, -12] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            >
              <Plane className="h-7 w-7 drop-shadow-sm sm:h-9 sm:w-9" strokeWidth={1.35} />
            </motion.div>
          )}
          <div className="absolute right-[12%] top-[17%] h-24 w-24 rounded-full bg-[#E2553C]/[0.06] blur-2xl sm:h-40 sm:w-40" />
        </div>

        <div className="relative mx-auto max-w-[1320px]">
          <div className="grid items-center gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12 xl:gap-16">
            {/* Editorial brand message */}
            <motion.div
              initial={false}
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.1, delayChildren: 0.05 } } }}
              className="relative z-10 max-w-2xl py-2 lg:py-8"
            >
              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.65 } } }}
                className="mb-6 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A94432]"
              >
                <span className="h-2 w-2 rounded-full bg-[#E2553C] shadow-[0_0_0_4px_rgba(226,85,60,.12)]" />
                Rohi International Travels · Since 1991
              </motion.div>

              <motion.div variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] } } }}>
                <Heading level={1} className="max-w-[680px] !text-[clamp(2.65rem,5.4vw,5.1rem)] !font-normal !normal-case !leading-[0.98] !tracking-[-0.065em] !text-[#151613]">
                  Every journey deserves a <span className="text-[#E2553C]">better way.</span>
                </Heading>
              </motion.div>

              <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.65 } } }}>
                <Text variant="small" className="mt-6 max-w-[490px] text-[15px] leading-[1.8] !text-[#5D5E57] sm:text-base">
                  Thoughtful travel support, exclusive airline group fares and dependable service for travellers and agency partners.
                </Text>
              </motion.div>

              {hero && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={hero.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.35 }}
                    className="mt-7 border-l-2 border-[#E2553C] pl-4"
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#85857D]">Featured route</span>
                    <span className="mt-1 block text-xl font-medium uppercase tracking-[-0.035em] text-[#171815] sm:text-2xl">
                      {hero.origin} <span className="text-[#E2553C]">→</span> {hero.destination}
                    </span>
                    <span className="font-urdu mt-1 block text-lg text-[#66675F]" lang="ur" dir="rtl">
                      {urduName(hero.origin, hero.origin_code)} {urduName(hero.destination, hero.destination_code)}
                    </span>
                  </motion.div>
                </AnimatePresence>
              )}

              <motion.div
                variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.6 } } }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => document.getElementById("live-fares")?.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth", block: "start" })}
                  className="inline-flex h-11 items-center justify-center gap-3 rounded-md bg-[#E2553C] px-5 text-[13px] font-semibold text-white shadow-[0_5px_16px_rgba(226,85,60,.18)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#C94B35] hover:shadow-[0_8px_22px_rgba(226,85,60,.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3F0E6]"
                >
                  Explore live fares <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {!psfData?.registrationHidden && (
                  <Button asChild size="lg" variant="outline" className="!h-11 !normal-case rounded-md border-[#D4CFC2] bg-transparent px-5 text-[13px] text-[#262720] hover:border-[#E2553C]/60 hover:bg-white/70">
                    <Link to="/agent/register">Register your agency</Link>
                  </Button>
                )}
              </motion.div>

              <div className="mt-8 flex items-center gap-3 text-[11px] font-medium text-[#77786F]">
                <ShieldCheck className="h-4 w-4 text-[#E2553C]" aria-hidden="true" />
                Trusted travel expertise since 1991
              </div>
            </motion.div>

            {/* Featured live fare — same real-time fare, schedule, copy and WhatsApp actions */}
            {hero ? (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="relative mx-auto w-full max-w-[650px]"
              >
                <div className="overflow-hidden rounded-[10px] border border-[#E3DED2] bg-white shadow-[0_22px_65px_rgba(39,35,25,.09)]">
                  <div className="relative h-[150px] overflow-hidden bg-[#D8D2C4] sm:h-[178px]">
                    <motion.img
                      src={heroImageFor(hero)}
                      alt=""
                      aria-hidden="true"
                      width={1200}
                      height={500}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      initial={false}
                      animate={shouldReduceMotion ? { scale: 1 } : { scale: [1, 1.055, 1] }}
                      transition={{ duration: 22, repeat: shouldReduceMotion ? 0 : Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#171815]/65 via-[#171815]/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
                      <div className="min-w-0 text-white">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.17em] text-white/75">Rohi · Live group fare</span>
                        <span className="mt-1 block truncate text-[clamp(1.45rem,3vw,2.25rem)] font-medium uppercase leading-none tracking-[-0.045em]">
                          {hero.origin} <span className="text-[#FF9A83]">→</span> {hero.destination}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full border border-white/30 bg-black/20 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {isFetching ? "Updating…" : `${heroIdx + 1} / ${heroFares.length}`}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE9E1] pb-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-[#F6F4EE] p-2">
                          <AirlineLogo name={hero.airline} height={26} className="max-h-6 w-auto" />
                        </span>
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#20211D]">{hero.airline}</span>
                          <span className="mt-0.5 block text-[11px] text-[#85857D]">
                            {classifyRoute(hero) === "DIRECT" ? "Direct flight" : classifyRoute(hero) === "CONNECTING" ? "Connecting flight" : "Flight details"}
                            {normalizeBaggageText(hero.baggage) ? ` · ${normalizeBaggageText(hero.baggage)}` : ""}
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A94432]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E2553C]" /> Available fare
                      </span>
                    </div>

                    <div className="grid gap-4 py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#898A82]">Flight schedule</span>
                        <div className="mt-2 space-y-2 font-sans tabular-nums">
                          {heroLines.map((line, i) => (
                            <motion.div
                              key={line}
                              initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.4, delay: 0.15 + i * 0.07 }}
                              className="border-l border-[#E8E3D8] pl-3 text-[12px] font-medium leading-relaxed tracking-[0.015em] text-[#33342E] sm:text-[13px]"
                            >
                              {line}
                            </motion.div>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-row items-end justify-between gap-4 border-t border-[#ECE9E1] pt-3 sm:min-w-[150px] sm:flex-col sm:items-start sm:justify-start sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#898A82]">Current fare</span>
                          <span className="mt-1 block text-lg font-semibold tracking-[-0.03em] text-[#171815]">
                            {formatFare(applyCommission(hero.price_text, commission))}
                          </span>
                          <span className="mt-1 block text-[10px] text-[#85857D]">Baggage: {normalizeBaggageText(hero.baggage) || "Included"}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onHeroCopy(buildHeroCopyText(hero, heroLines))}
                          title="Copy this fare in WhatsApp format"
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#E4E0D6] bg-[#FAF9F6] px-3 text-[11px] font-semibold text-[#4B4C45] transition-colors hover:border-[#E2553C]/40 hover:bg-[#F9ECE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C]"
                        >
                          <CopyIcon className="h-3.5 w-3.5" /> {heroCopied ? "Copied" : "Copy fare"}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE9E1] pt-4">
                      <span className="text-[10px] text-[#85857D]">Live group inventory · Confirm on WhatsApp</span>
                      <motion.button
                        type="button"
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                        onClick={() => openWhatsApp(buildBookNowText(hero, heroLines))}
                        className="inline-flex h-9 items-center gap-2 rounded-md bg-[#E2553C] px-4 text-[11px] font-semibold text-white shadow-[0_3px_10px_rgba(226,85,60,.16)] transition-colors hover:bg-[#C94B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2"
                      >
                        Book this fare <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="flex min-h-[280px] items-center justify-center border border-dashed border-[#D4CFC2] bg-white/60 p-8 text-center text-sm text-[#77786F]">
                Live group fares will appear here when available.
              </div>
            )}
          </div>

          {/* Editorial route strip — selectable, sourced only from current live group fares */}
          {heroFares.length > 1 && (
            <div className="mt-8 border-t border-[#DCD7CA] pt-5 sm:mt-10 sm:pt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#77786F]">Explore current group fares</span>
                <span className="text-[10px] tabular-nums text-[#929188]">{heroFares.length} live options</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {heroFares.slice(0, 5).map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHeroIdx(i)}
                    aria-pressed={i === heroIdx}
                    className={`group relative flex min-h-[76px] items-center gap-3 overflow-hidden rounded-md border px-3 py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] ${i === heroIdx ? "border-[#E2553C]/60 bg-white shadow-[0_4px_16px_rgba(226,85,60,.09)]" : "border-[#DCD7CA] bg-white/55 hover:border-[#E2553C]/35 hover:bg-white"}`}
                  >
                    <span className="relative h-12 w-14 shrink-0 overflow-hidden rounded bg-[#F3F0E6]">
                      <img src={heroImageFor(f)} alt="" aria-hidden="true" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold uppercase text-[#292A25]">{f.origin_code || f.origin} <span className="text-[#E2553C]">→</span> {f.destination_code || f.destination}</span>
                      <span className="mt-1 block truncate text-[10px] text-[#85857D]">{f.airline}</span>
                    </span>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${i === heroIdx ? "bg-[#E2553C]" : "bg-[#D4D0C6] group-hover:bg-[#E2553C]/60"}`} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section data-moment="word-highlight" className="rohi-moment-section">
        <div className="wrap mx-auto max-w-7xl px-4">
          <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.1em] text-[#B83D2B]">Rohi International Travels · Trusted since 1991</p>
          <p className="rohi-moment-copy">
            From the first fare search to the final boarding call, <strong>trusted travel support</strong> brings every journey closer to a smooth departure.
          </p>
        </div>
      </section>

      {/* Airline logos — centered, unboxed partner strip */}
      <section id="airline-partners" aria-label="Airline partners" className="scroll-mt-24 border-y border-black/5 bg-white py-5 sm:py-6">
        <div className="wrap mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-7 gap-y-4 px-4">
          {PARTNER_AIRLINES.map((airline) => (
            <div key={airline.name} className="flex h-14 min-w-[112px] items-center justify-center">
              <AirlineLogo name={airline.name} height={44} className="max-h-11 max-w-[124px]" loading="eager" />
            </div>
          ))}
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
        <div className="wrap mx-auto max-w-7xl px-4">
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Text variant="small" className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B83D2B] leading-[normal]">Live group fares</Text>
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
      <section className="wrap mx-auto mt-8 max-w-7xl px-4">
        <div className="flex snap-x flex-wrap gap-2 pb-2" role="group" aria-label="Filter fares by destination">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
              className={`min-h-11 shrink-0 snap-start rounded-md px-4 text-xs font-bold uppercase transition focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2 ${
                activeCat === c
                  ? "bg-[#E2553C] text-black shadow-md ring-2 ring-accent/40"
                  : "border border-border bg-card text-card-foreground hover:border-accent hover:bg-secondary"
              }`}
            >
              {c === "ALL" ? "ALL DESTINATIONS" : c}
            </button>
          ))}
        </div>
      </section>

      {/* Fare list */}
      <section id="live-fares" className="mx-auto mt-10 max-w-7xl px-4 pb-6 animate-premium-fade-up scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Text variant="small" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#C94B35] leading-[normal]">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#C94B35]" />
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
        <div className={`mt-6 ${filtered.length > 0 ? "xl:overflow-hidden xl:rounded-[20px] xl:bg-white xl:p-2 xl:shadow-[0_10px_30px_rgba(20,20,19,0.07)]" : ""}`}>
        {filtered.length > 0 && (
          <div className="hidden rounded-xl bg-[#F4EFEA] xl:block">
            <div className="grid xl:grid-cols-[112px_minmax(max-content,1.5fr)_minmax(0,1.5fr)_80px_minmax(0,1fr)_132px_200px] items-center gap-x-6 px-7 py-3.5 font-sans text-[11px] font-bold uppercase tracking-[0.08em] text-[#57534e]">
              <span className="text-center">Airline</span>
              <span className="text-center">Route</span>
              <span className="text-center">Schedule</span>
              <span className="text-center">Bag</span>
              <span className="text-center">Sector</span>
              <span className="text-center">Fare</span>
              <span className="text-center">Actions</span>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-1 xl:gap-0">
          {filtered.map((f, i) => (
            <div key={f.id} className="animate-premium-fade-up xl:border-b xl:border-[#F4EFEA] xl:last:border-b-0" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}>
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

      {/* Services — responsive photo grid with clear, accessible labels */}
      {services.length > 0 && (
        <section id="our-services" className="-mt-6 bg-[#F7F7F7] py-6 md:py-12">
          <div className="mx-auto max-w-7xl px-4 lg:px-0">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Text variant="small" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B83D2B] leading-[normal]">Travel, made simpler</Text>
                <Heading level={2} className="mt-2 font-sans text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#111111] md:text-[36px]">Travel services</Heading>
                <Text variant="small" className="mt-3 max-w-xl text-sm leading-relaxed text-[#4B4B4B]">Practical travel support, from flight bookings and Umrah to visas and trip essentials.</Text>
              </div>
            </div>
            <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => {
                const img = serviceImageFor(service.label);
                return (
                  <motion.div
                    key={service.id}
                    whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      to="/inquiry"
                      search={{ service: service.label }}
                      className="group/card relative flex min-h-[220px] w-full overflow-hidden rounded-2xl bg-black text-white shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-shadow duration-300 hover:shadow-[0_16px_34px_rgba(0,0,0,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2"
                    >
                      <img
                        src={img}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        width={800}
                        height={600}
                        decoding="async"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (el.src !== SERVICE_DEFAULT_IMAGE) el.src = SERVICE_DEFAULT_IMAGE;
                        }}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover/card:scale-[1.03]"
                      />
                      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/5" />
                      <div className="relative z-10 mt-auto w-full p-3 sm:p-4">
                        <div className="flex items-end justify-between gap-4 rounded-xl border border-black/10 bg-white p-4 shadow-lg">
                          <div className="min-w-0">
                            <Text variant="small" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B83D2B] leading-[normal]">Explore service</Text>
                            <Heading level={3} className="mt-1 font-sans text-xl font-semibold leading-tight tracking-[-0.02em] text-[#111111]">{service.label}</Heading>
                          </div>
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#C94B35] text-white shadow-md transition-transform duration-200 motion-safe:group-hover/card:translate-x-0.5">
                            <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
            <div className="mt-8 flex flex-col items-start gap-3 border-t border-black/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Text variant="small" className="text-sm text-[#4B4B4B] leading-[normal]">Need help choosing the right service?</Text>
              <button
                type="button"
                onClick={() => navigate({ to: "/inquiry" })}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C94B35] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(201,75,53,0.20)] transition-colors hover:bg-[#B83D2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2"
              >
                Send Your Query <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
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
  const baggage = normalizeBaggageText(f.baggage) || "Included";
  const fareText = (f.price_text || "FARE ON WHATSAPP").replace(/^fare\s*:\s*/i, "").trim() || "FARE ON WHATSAPP";
  return [
    `*${f.origin.toUpperCase()} → ${f.destination.toUpperCase()}*`,
    "",
    `*${f.airline.toUpperCase()}*`,
    "",
    scheduleLines.join("\n"),
    "",
    `Baggage: *${baggage}*`,
    "",
    `Fare: *${fareText}*`,
  ].join("\n");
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
      className="group relative h-full overflow-hidden rounded-[18px] bg-card font-sans shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-16px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.07] transition-all duration-[var(--duration-base)] hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(0,0,0,0.04),0_18px_36px_-18px_rgba(0,0,0,0.25)] xl:rounded-none xl:bg-transparent xl:shadow-none xl:ring-0 xl:hover:translate-y-0 xl:hover:bg-[#FAF9F5] xl:hover:shadow-none"
      style={{ fontFeatureSettings: '"cv11", "ss01", "tnum"' }}
    >
      <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-4 p-5 xl:grid-cols-[112px_minmax(max-content,1.5fr)_minmax(0,1.5fr)_80px_minmax(0,1fr)_132px_200px] xl:gap-x-6 xl:px-7 xl:py-4">
        {/* Airline */}
        <div className="order-1 min-w-0 xl:order-none">
          <div className="flex h-12 w-full items-center justify-center rounded-xl bg-white px-2 ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <AirlineLogo name={f.airline} height={30} className="max-h-[30px] w-auto" />
          </div>
          <div className="mt-2 hidden truncate text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-black/45 xl:block" title={f.airline}>{f.airline}</div>
        </div>

        {/* Route + type */}
        <div className="order-2 min-w-0 xl:order-none">
          <h4 className="flex flex-nowrap items-center gap-x-1.5 whitespace-nowrap text-[13px] font-bold uppercase leading-tight tracking-[0.005em] text-navy sm:text-[15px] xl:text-[14px]">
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
        <div className="order-3 flex flex-col items-end justify-center text-right xl:order-6 xl:items-center xl:text-center">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-black/40 xl:hidden">Group fare</span>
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

        {/* Flight schedule: one plain line per leg, e.g. "12 JAN LHE JED 0425 0740" */}
        <div className="order-4 col-span-3 min-w-0 space-y-1 rounded-xl bg-[#FAF9F5] p-3 tabular-nums text-[#141413] xl:order-3 xl:col-span-1 xl:bg-transparent xl:p-0 xl:text-center">
          {scheduleLines.length > 0 ? (
            scheduleLines.map((line, i) => (
              <div key={i} className="whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.02em] xl:text-[13.5px]">
                {line.toUpperCase().replace(/^(\d{1,2})\s*([A-Z]{3})\b/, "$1 $2").replace(/\s+/g, " ")}
              </div>
            ))
          ) : (
            <span className="text-black/40">—</span>
          )}
        </div>

        {/* Baggage */}
        <div className="order-5 col-span-2 flex items-center xl:order-4 xl:col-span-1 xl:justify-center">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4EFEA] px-2.5 py-1.5 text-[12px] font-bold tabular-nums text-[#141413] xl:bg-transparent xl:px-0 xl:text-[14px] xl:font-medium">
            <Luggage className="h-3.5 w-3.5 text-gold xl:hidden" aria-hidden="true" />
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
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[11.5px] font-bold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold xl:h-10 ${copied ? "bg-success-soft text-success" : "bg-[#F4EFEA] text-[#141413] hover:bg-[#ebe3db]"}`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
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
const NABAWI = "https://images.pexels.com/photos/29102586/pexels-photo-29102586.jpeg?auto=compress&cs=tinysrgb&w=1920"; // High-quality Madinah Mosque
const KAABA_HERO = "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1920&q=80";



const SERVICE_IMAGE_RULES: Array<[RegExp, string]> = [
  [/umrah|makkah|mecca|hajj|ziarat/i, KAABA_HERO],
  [/madinah|medina|nabawi/i, NABAWI],
  [/visa|passport|appointment|navttc|embass/i, "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=800&q=80"],
  [/void|dummy|itinerary/i, "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80"],
  [/discount|voucher|deal|offer|promo/i, "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80"],
  [/hotel|stay|accommodation/i, "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"],
  [/tour|holiday|package|vacation/i, "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"],
  [/transfer|transport|car/i, "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=800&q=80"],
  [/insurance/i, "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=800&q=80"],
  [/group|fare|ticket|flight|airline/i, "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80"],
];
const SERVICE_DEFAULT_IMAGE = "/assets/agent-airplane-hero.jpg";
export function serviceImageFor(label: string): string {
  for (const [rx, url] of SERVICE_IMAGE_RULES) if (rx.test(label)) return url;
  return SERVICE_DEFAULT_IMAGE;
}

const DESTINATION_IMAGES: Record<string, string> = {
  JEDDAH: "https://images.pexels.com/photos/34744916/pexels-photo-34744916.jpeg?auto=compress&cs=tinysrgb&w=1920", // High-quality Jeddah Corniche/Cityscape landmark
  MAKKAH: KAABA_HERO,
  MECCA: KAABA_HERO,
  UMRAH: KAABA_HERO,
  MEDINA: NABAWI,
  MADINAH: NABAWI,
  RIYADH: "https://images.pexels.com/photos/31849530/pexels-photo-31849530.jpeg?auto=compress&cs=tinysrgb&w=1920",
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









