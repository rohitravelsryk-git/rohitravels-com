import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Search, Eye, EyeOff, Rows3, LayoutGrid, Minus, PlaneTakeoff, Plus, ShieldCheck, X } from "lucide-react";


import { supabase } from "@/integrations/supabase/client";
import { AirlineLogo, formatFare } from "@/routes/index";
import { buildFareShareText } from "@/lib/fare-format";
import { getSectorSoldCounts } from "@/lib/agent-fares.functions";
import { listFares } from "@/lib/fares.functions";
import { maskedPriceText } from "@/lib/fare-mask";
import { notifyBookingCreated } from "@/lib/agent-bookings.functions";
import { requestBookingOtp, resendBookingOtp, verifyBookingOtp, createVerifiedBooking } from "@/lib/booking-otp.functions";
import { isReturnFare, umrahCategoryLabel } from "@/lib/umrah";

export const Route = createFileRoute("/_agentapp/agent/fares")({
  ssr: false,
  component: FaresPage,
});

type Fare = {
  id: string;
  origin: string; origin_code: string;
  destination: string; destination_code: string;
  airline: string; flight_date: string;
  flight_number: string | null;
  depart_time: string | null; arrive_time: string | null;
  baggage: string | null; category: string;
  price_text: string; is_featured: boolean; sort_order: number;
  flight_details: string | null;
  meal: string | null; seats: string | null;
  group_type?: string;
  hide_fare_after_2h?: boolean;
  auto_hide_hours?: number;
  updated_at: string;
};

function parseSeatsTotal(seats: string | null | undefined): number {
  if (!seats) return 0;
  const m = String(seats).match(/(\d+)\s*(?:out of|of|\/)\s*(\d+)/i);
  if (m) return parseInt(m[2], 10) || 0;
  const n = parseInt(String(seats).replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function FaresPage() {
  const [fares, setFares] = useState<Fare[]>([]);
  const [sold, setSold] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [origin, setOrigin] = useState("ALL");
  const [destination, setDestination] = useState("ALL");
  const [booking, setBooking] = useState<Fare | null>(null);
  const [viewMode, setViewMode] = useState<"row" | "card">(() => {
    if (typeof window === "undefined") return "row";
    return (localStorage.getItem("rohi-fares-view") as "row" | "card") || "row";
  });
  const [showSectorRow, setShowSectorRow] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const v = localStorage.getItem("rohi-fares-show-sector-row");
    return v === null ? false : v === "1";
  });
  const [showSectorCard, setShowSectorCard] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const v = localStorage.getItem("rohi-fares-show-sector-card");
    return v === null ? true : v === "1";
  });
  const showSector = viewMode === "row" ? showSectorRow : showSectorCard;
  const setShowSector = viewMode === "row" ? setShowSectorRow : setShowSectorCard;
  useEffect(() => { try { localStorage.setItem("rohi-fares-view", viewMode); } catch { /* noop */ } }, [viewMode]);
  useEffect(() => { try { localStorage.setItem("rohi-fares-show-sector-row", showSectorRow ? "1" : "0"); } catch { /* noop */ } }, [showSectorRow]);
  useEffect(() => { try { localStorage.setItem("rohi-fares-show-sector-card", showSectorCard ? "1" : "0"); } catch { /* noop */ } }, [showSectorCard]);
  const fetchSold = useServerFn(getSectorSoldCounts);
  const fetchFares = useServerFn(listFares);

  const loadData = () => {
    // Server-side masked list: while masking is active the real amount never
    // reaches the browser.
    fetchFares()
      .then((rows: any) => {
        const nextFares = (rows ?? []) as Fare[];
        setFares(nextFares);
        // Keep an already-open booking form synchronized with Admin edits.
        // Without this, the table refreshes but the modal retains its stale
        // fare object until the agent closes and reopens it.
        setBooking((current) => {
          if (!current) return null;
          return nextFares.find((row) => row.id === current.id) ?? null;
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
    fetchSold().then((counts) => {
      setSold(counts ?? {});
    }).catch((err) => console.error('Failed to fetch sold counts:', err));
  };

  useEffect(() => {
    loadData();
    
    // Real-time sync for fares and bookings (seat availability)
    const faresChannel = supabase
      .channel("agent-fares-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "fares" }, () => loadData())
      .subscribe();

    const bookingsChannel = supabase
      .channel("agent-bookings-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_bookings" }, () => {
        fetchSold().then((counts) => setSold(counts ?? {}));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "group_tickets" }, () => {
        fetchSold().then((counts) => setSold(counts ?? {}));
      })
      .subscribe();

    // Re-check masking windows every minute so an expiring fare flips to
    // "FARE ON WHATSAPP" without a manual refresh.
    const maskTimer = setInterval(loadData, 60_000);

    return () => {
      clearInterval(maskTimer);
      supabase.removeChannel(faresChannel);
      supabase.removeChannel(bookingsChannel);
    };
  }, [fetchSold]);

  const origins = useMemo(
    () => Array.from(new Set(fares.map((f) => f.origin_code.toUpperCase()))).sort(),
    [fares],
  );
  const destinations = useMemo(() => {
    const src = origin === "ALL" ? fares : fares.filter((f) => f.origin_code.toUpperCase() === origin);
    return Array.from(new Set(src.map((f) => f.destination_code.toUpperCase()))).sort();
  }, [fares, origin]);

  const filtered = useMemo(() => fares.filter((f) => {
    if (origin !== "ALL" && f.origin_code.toUpperCase() !== origin) return false;
    if (destination !== "ALL" && f.destination_code.toUpperCase() !== destination) return false;
    if (!filter) return true;
    const q = filter.toLowerCase();
    return [f.origin, f.destination, f.airline, f.origin_code, f.destination_code, f.flight_number]
      .some((v) => v?.toLowerCase().includes(q));
  }), [fares, filter, origin, destination]);

  const grouped = useMemo(() => {
    const map = new Map<string, Fare[]>();
    for (const f of filtered) {
      const key = `${f.origin_code.toUpperCase()}-${f.destination_code.toUpperCase()}`;
      const arr = map.get(key) ?? [];
      arr.push(f);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  function seatsFor(f: Fare): { available: number | null; total: number; label: string } {
    const total = parseSeatsTotal(f.seats);
    if (!total) return { available: null, total: 0, label: f.seats ?? "—" };
    
    // We isolate sold counts strictly by the fare_id to ensure specific groups (even on same sector)
    // show correct remaining inventory.
    const soldCount = sold[f.id] ?? 0;
    const available = Math.max(total - soldCount, 0);
    return { available, total, label: `${available} out of ${total}` };
  }

  /** Shared per-fare derived data, reused by the table row, mobile stacked
   * row, and card views so all three stay in sync. */
  function fareMeta(f: Fare) {
    const isReturn = f.flight_details?.includes("--- RETURN ---") ?? false;
    let details = f.flight_details ?? "";
    if (isReturn) {
      const [dep, ret] = (f.flight_details || "").split("--- RETURN ---").map((s) => s.trim());
      details = `DEPARTURE:\n${dep}\n\nRETURN:\n${ret}`;
    } else {
      const year = new Date().getFullYear();
      details = f.flight_details
        ?? `${f.flight_date} ${year} ${f.origin_code} ${f.destination_code}${f.depart_time ? ` ${f.depart_time}` : ""}${f.arrive_time ? ` ${f.arrive_time}` : ""}${f.flight_number ? ` ${f.flight_number}` : ""}`;
    }
    const s = seatsFor(f);
    const priceText = maskedPriceText(f);
    const priceIsNumeric = /\d/.test(priceText || "");
    const seatPct = s.total ? Math.round(((s.available ?? 0) / s.total) * 100) : null;
    const seatTone: "crit" | "mid" | "ok" | null = seatPct === null ? null : seatPct <= 25 ? "crit" : seatPct <= 60 ? "mid" : "ok";
    const isSold = s.available === 0 && f.group_type === "self";
    return { isReturn, details, s, priceText, priceIsNumeric, seatPct, seatTone, isSold };
  }

  return (
    <div className="p-3 md:p-5 relative pb-32 animate-premium-fade">

      <div className="mb-3 rounded-xl border border-gray-200 bg-white/90 p-3 shadow-sm backdrop-blur-sm sm:mb-4 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-gold">
              <PlaneTakeoff className="h-4.5 w-4.5" />
            </span>
            <div>
              <h1 className="font-sans text-lg font-bold leading-tight text-navy sm:text-xl">Group Fares</h1>
              <p className="text-[10px] leading-snug text-gray-500 sm:text-[11px]">Live fares · Choose a sector to book</p>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 items-center gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2">
            <div className="relative col-span-2 sm:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter by airline, city, flight #…"
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-8 pr-3 text-xs shadow-sm outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10 sm:w-56 sm:rounded-full"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSector((v) => !v)}
              title="Show or hide the Urdu Sector column"
              className={`inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold tracking-wide transition sm:rounded-full sm:px-3 ${
                showSector ? "border-navy/25 bg-navy/[0.06] text-navy" : "border-gray-300 bg-white text-gray-400 hover:text-gray-600"
              }`}
            >
              {showSector ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} <span className="font-urdu" dir="rtl">اردو</span>
            </button>

            <div className="col-span-2 inline-flex w-full items-center justify-center rounded-lg border border-gray-300 bg-white p-0.5 shadow-sm sm:col-span-1 sm:w-auto sm:rounded-full">
              <button
                type="button"
                onClick={() => setViewMode("row")}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-wide transition sm:flex-none sm:text-[10.5px] ${
                  viewMode === "row" ? "bg-navy text-navy-foreground shadow-sm" : "text-gray-500 hover:text-navy"
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" /> Row
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-bold tracking-wide transition sm:flex-none sm:text-[10.5px] ${
                  viewMode === "card" ? "bg-navy text-navy-foreground shadow-sm" : "text-gray-500 hover:text-navy"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-2 border-t border-gray-100 pt-3 sm:grid-cols-2 sm:gap-3">
          <div className="min-w-0">
            
            <div className="flex gap-1.5 overflow-x-auto pb-1">
            <FilterPill active={origin === "ALL"} onClick={() => { setOrigin("ALL"); setDestination("ALL"); }}>
              ALL ORIGINS
            </FilterPill>
            {origins.map((o) => (
              <FilterPill key={o} active={origin === o} onClick={() => { setOrigin(o); setDestination("ALL"); }}>
                {o}
              </FilterPill>
            ))}
            </div>
          </div>

          <div className="min-w-0">
            
            <div className="flex gap-1.5 overflow-x-auto pb-1">
            <FilterPill active={destination === "ALL"} onClick={() => setDestination("ALL")} variant="dest">
              ALL DESTINATIONS
            </FilterPill>
            {destinations.map((d) => (
              <FilterPill key={d} active={destination === d} onClick={() => setDestination(d)} variant="dest">
                {d}
              </FilterPill>
            ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading fares…</p>
      ) : grouped.length === 0 ? (
        <p className="text-gray-500">No fares match your filter.</p>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {grouped.map(([sector, rows]) => (
            <section key={sector} className="animate-premium-fade rounded-lg border border-border bg-card p-2 shadow-sm sm:rounded-xl sm:p-3">
              <div className="mb-2 flex items-center justify-center gap-2">
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-gold/70" />
                <h2 className="font-sans text-lg font-bold tracking-[0.16em] text-navy sm:text-xl sm:tracking-[0.22em]">{sector}</h2>
                <span className="text-base text-gold">✈</span>
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-gold/70" />
              </div>

              {(() => {
                const rowMetas = rows.map((f) => ({ f, m: fareMeta(f) }));
                const showGetFare = rowMetas.some(({ m }) => !m.priceIsNumeric);
                return viewMode === "card" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {rowMetas.map(({ f, m }) => {
                    return (
                      <div
                        key={f.id}
                        className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-card shadow-[var(--shadow-card)] transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] hover:-translate-y-1 hover:shadow-[var(--shadow-lg)]"
                      >
                        <span
                          className={`absolute inset-y-0 left-0 w-1 ${
                            m.seatTone === "crit" ? "bg-destructive" : m.seatTone === "mid" ? "bg-warning" : m.seatTone === "ok" ? "bg-success" : "bg-gray-200"
                          }`}
                        />
                        <div className="flex items-center gap-2.5 border-b border-gray-100 bg-gray-50/60 px-3.5 py-2.5">
                          <div className="flex h-10 min-w-[56px] max-w-[80px] px-1.5 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white shadow-xs">
                            <AirlineLogo name={f.airline} height={28} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-navy">
                              <span className="truncate">{f.origin.toUpperCase()}</span>
                              <span className="text-gold">→</span>
                              <span className="truncate">{f.destination.toUpperCase()}</span>
                            </div>
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-navy/40">
                              {f.origin_code.toUpperCase()} – {f.destination_code.toUpperCase()}
                            </div>
                          </div>
                          {showSector && (
                            <div dir="rtl" className="font-urdu shrink-0 text-right text-[15px] leading-none text-gray-800">
                              {urduRoute(f.origin, f.destination)}
                            </div>
                          )}
                        </div>

                        <div className="flex-1 px-3.5 py-2.5">
                          <FlightDetailsCard isReturn={m.isReturn} details={m.details} />
                          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                            <span className="font-semibold text-gray-600">🧳 {f.baggage ?? "—"}</span>
                            <span className="font-semibold text-gray-600">🍽 {f.meal ?? "—"}</span>
                            <div className="flex items-center gap-2">
                              <SeatsCell s={m.s} isSold={m.isSold} tone={m.seatTone} />
                              <SeatBar seatPct={m.seatPct} seatTone={m.seatTone} />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/50 px-3.5 py-3">
                          <FareValue priceText={m.priceText} priceIsNumeric={m.priceIsNumeric} />
                          <div className="flex items-center gap-2">
                            <GetFareButton f={f} priceIsNumeric={m.priceIsNumeric} />
                            <BookNowButton onClick={() => setBooking(f)} disabled={m.isSold} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  {/* Desktop / tablet: full row table, no forced horizontal scroll */}
                  <div className="hidden overflow-x-auto rounded-lg border border-gray-200 bg-background shadow-[0_2px_10px_rgba(15,23,42,0.05)] md:block">
                    <table className="w-full table-fixed border-collapse text-xs">
                      <thead className="bg-navy text-navy-foreground">
                        <tr className="divide-x divide-white/10">
                          {[
                            { label: "AIRLINE", w: 6 },
                            { label: "FROM", w: 7 },
                            { label: "TO", w: 7 },
                            { label: "FLIGHT DETAILS", w: 25 },
                            { label: "BAGGAGE", w: 7 },
                            { label: "MEAL", w: 6 },
                            { label: "SEATS", w: 6 },
                            ...(showSector ? [{ label: "SECTOR", w: 8 }] : []),
                            { label: "FARE", w: 10 },
                            ...(showGetFare ? [{ label: "GET FARE", w: 8 }] : []),
                            { label: "ACTION", w: 10 },
                          ].map((h, i) => (
                            <th
                              key={i}
                              style={{ width: `${h.w}%` }}
                              className="whitespace-nowrap px-3 py-3 text-center text-[10.5px] font-bold uppercase tracking-[0.1em]"
                            >
                              {h.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rowMetas.map(({ f, m }, idx) => {
                          return (
                            <tr
                              key={f.id}
                              className={`divide-x divide-gray-100 border-t align-middle transition-colors hover:bg-secondary/50 ${idx % 2 === 1 ? "bg-gray-50/60" : ""} border-gray-100`}
                            >
                              <td className="px-3 py-2 text-center">
                                <div className="mx-auto flex h-12 min-w-[64px] max-w-[96px] px-2 items-center justify-center overflow-hidden rounded-lg border border-border bg-white shadow-xs">
                                  <AirlineLogo name={f.airline} height={36} />
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-center align-middle font-bold text-navy">
                                <div className="flex flex-col items-center leading-tight">
                                  <span className="truncate">{f.origin.toUpperCase()}</span>
                                  <span className="text-[10px] font-bold text-navy/40 uppercase">{f.origin_code.toUpperCase()}</span>
                                  {m.isReturn && (
                                    <>
                                      <div className="my-0.5 h-[1px] w-8 bg-gray-200" />
                                      <span className="truncate">{f.destination.toUpperCase()}</span>
                                      <span className="text-[10px] font-bold text-navy/40 uppercase">{f.destination_code.toUpperCase()}</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-center align-middle font-bold text-navy">
                                <div className="flex flex-col items-center leading-tight">
                                  <span className="truncate">{f.destination.toUpperCase()}</span>
                                  <span className="text-[10px] font-bold text-navy/40 uppercase">{f.destination_code.toUpperCase()}</span>
                                  {m.isReturn && (
                                    <>
                                      <div className="my-0.5 h-[1px] w-8 bg-gray-200" />
                                      <span className="truncate">{f.origin.toUpperCase()}</span>
                                      <span className="text-[10px] font-bold text-navy/40 uppercase">{f.origin_code.toUpperCase()}</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-center align-middle text-gray-800">
                                <FlightDetailsBlock isReturn={m.isReturn} details={m.details} dense />
                              </td>
                              <td className="px-3 py-2 text-center text-[12px] font-medium text-gray-700">{f.baggage ?? "—"}</td>
                              <td className="px-3 py-2 text-center text-[12px] font-bold text-gray-900">{f.meal ?? "—"}</td>
                              <td className="px-3 py-2 text-center align-middle text-[11px]">
                                <div className="flex flex-col items-center">
                                  <SeatsCell s={m.s} isSold={m.isSold} tone={m.seatTone} />
                                  <SeatBar seatPct={m.seatPct} seatTone={m.seatTone} />
                                </div>
                              </td>
                              {showSector && (
                                <td dir="rtl" className="font-urdu px-2 py-2 text-center align-middle">
                                  <span className="inline-flex items-center justify-center text-[20px] leading-none text-gray-900">
                                    {urduRoute(f.origin, f.destination)}
                                  </span>
                                </td>
                              )}
                              <td className="px-3 py-2 text-center align-middle">
                                <FareValue priceText={m.priceText} priceIsNumeric={m.priceIsNumeric} />
                              </td>
                              {showGetFare && (
                                <td className="px-3 py-2 text-center align-middle">
                                  <GetFareButton f={f} priceIsNumeric={m.priceIsNumeric} />
                                </td>
                              )}
                              <td className="px-3 py-2 text-center align-middle">
                                <BookNowButton onClick={() => setBooking(f)} disabled={m.isSold} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile: stacked rows, no horizontal scrollbar */}
                  <div className="space-y-2.5 md:hidden">
                    {rowMetas.map(({ f, m }) => {
                      return (
                        <div
                          key={f.id}
                          className={`relative overflow-hidden rounded-lg border bg-background shadow-sm ${
                            m.seatTone === "crit" ? "border-l-4 border-l-destructive border-y-gray-200 border-r-gray-200" : "border-gray-200"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 border-b border-gray-100 bg-gray-50/60 px-3 py-2">
                            <div className="flex h-9 min-w-[52px] max-w-[76px] px-1.5 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white shadow-xs">
                              <AirlineLogo name={f.airline} height={24} />
                            </div>
                            <div className="min-w-0 flex-1 text-[12px] font-bold text-navy">
                              {f.origin.toUpperCase()} <span className="text-gold">→</span> {f.destination.toUpperCase()}
                              <div className="text-[10px] font-semibold uppercase text-navy/40">{f.origin_code.toUpperCase()} – {f.destination_code.toUpperCase()}</div>
                            </div>
                            {showSector && (
                              <div dir="rtl" className="font-urdu shrink-0 text-[14px] leading-none text-gray-800">
                                {urduRoute(f.origin, f.destination)}
                              </div>
                            )}
                          </div>
                          <div className="px-3 py-2">
                            <FlightDetailsBlock isReturn={m.isReturn} details={m.details} />
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                              <span className="font-semibold text-gray-600">🧳 {f.baggage ?? "—"}</span>
                              <span className="font-semibold text-gray-600">🍽 {f.meal ?? "—"}</span>
                              <SeatsCell s={m.s} isSold={m.isSold} tone={m.seatTone} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/50 px-3 py-2.5">
                            <FareValue priceText={m.priceText} priceIsNumeric={m.priceIsNumeric} />
                            <div className="flex items-center gap-2">
                              <GetFareButton f={f} priceIsNumeric={m.priceIsNumeric} />
                              <BookNowButton onClick={() => setBooking(f)} disabled={m.isSold} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
              })()}
            </section>
          ))}
        </div>
      )}

      {booking && <BookingModal fare={booking} onClose={() => setBooking(null)} sold={sold} />}
    </div>
  );
}


/** Formats a fare's flight-details text, splitting DEPARTURE/RETURN blocks
 * and inserting the current year into bare "11SEP" style date tokens. Shared
 * by the table cell, the mobile stacked row, and the card view. */
function fixFlightDetailYear(details: string): string {
  const year = new Date().getFullYear();
  return (details || "").split("\n").map((line) => {
    if (/^\d{1,2}[A-Z]{3}/.test(line)) {
      const parts = line.split(/\s+/);
      if (!parts[1] || !/^\d{4}$/.test(parts[1])) {
        parts.splice(1, 0, String(year));
        return parts.join(" ");
      }
    }
    return line;
  }).join("\n");
}

function FlightDetailsBlock({ isReturn, details, dense = false }: { isReturn: boolean; details: string; dense?: boolean }) {
  const cls = dense
    ? "font-sans tabular-nums text-[11px] font-bold leading-tight uppercase whitespace-pre"
    : "font-sans tabular-nums text-[12.5px] font-bold leading-relaxed uppercase whitespace-pre-line";
  if (isReturn) {
    const [dep, ret] = (details || "").split("--- RETURN ---").map((s) => s.trim());
    return (
      <div className={`flex flex-col items-center text-center ${cls}`}>
        <div className={dense ? "whitespace-pre" : "whitespace-pre-line"}>{fixFlightDetailYear(dep)}</div>
        <div className={dense ? "mt-1 whitespace-pre" : "mt-1 whitespace-pre-line"}>{fixFlightDetailYear(ret)}</div>
      </div>
    );
  }
  return <div className={`text-center ${cls}`}>{fixFlightDetailYear(details || "—")}</div>;
}

/** Flight-details rendering used inside the Card view — left-aligned, plain
 * sans-serif, normal case (matches the reference card mock rather than the
 * dense monospace table style). */
function FlightDetailsCard({ isReturn, details }: { isReturn: boolean; details: string }) {
  const cls = "font-sans text-[13px] font-medium leading-snug text-gray-700 whitespace-pre-line";
  if (isReturn) {
    const [dep, ret] = (details || "").split("--- RETURN ---").map((s) => s.trim());
    return (
      <div className={`flex flex-col text-left ${cls}`}>
        <div>{fixFlightDetailYear(dep)}</div>
        <div className="mt-1">{fixFlightDetailYear(ret)}</div>
      </div>
    );
  }
  return <div className={`text-left ${cls}`}>{fixFlightDetailYear(details || "—")}</div>;
}

function SeatsCell({ s, isSold, tone }: { s: { available: number | null; total: number; label: string }; isSold: boolean; tone: "crit" | "mid" | "ok" | null }) {
  if (isSold) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm ring-1 ring-navy/30">
        Sold
      </span>
    );
  }
  if (s.available === null) return <span className="text-gray-500">{s.label}</span>;
  const toneCls = tone === "crit" ? "text-destructive" : tone === "mid" ? "text-warning" : "text-success";
  return <span className={`font-bold ${toneCls}`}>{s.label}</span>;
}

/** Slim scarcity bar — visually reinforces urgency without extra row height. */
function SeatBar({ seatPct, seatTone }: { seatPct: number | null; seatTone: "crit" | "mid" | "ok" | null }) {
  if (seatPct === null) return null;
  const barColor = seatTone === "crit" ? "bg-destructive" : seatTone === "mid" ? "bg-warning" : "bg-success";
  return (
    <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-gray-200">
      <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.max(seatPct, 4)}%` }} />
    </div>
  );
}

/** WhatsApp-green "Get Fare" button. Only ever shown when the fare column
 * holds a non-numeric value (i.e. the price is currently masked / on
 * request) — once a real number is visible there is nothing left to ask
 * for on WhatsApp. */
function GetFareButton({ f, priceIsNumeric, full }: { f: Fare; priceIsNumeric: boolean; full?: boolean }) {
  if (priceIsNumeric) return null;
  return (
    <button
      onClick={() => {
        const text = buildFareShareText(f);
        const phone = "923056622988";
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(text.trim())}`;
        window.open(url, "_blank", "noopener,noreferrer");
      }}
      style={{ backgroundColor: "#25D366", borderColor: "#128C7E", color: "#ffffff" }}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wide shadow-sm transition hover:brightness-95 active:scale-95 ${full ? "w-full" : ""}`}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm0 2a8 8 0 016.9 12l1.1 3.9-4-1.1A8 8 0 1112 4z" /></svg>
      Get Fare
    </button>
  );
}

function BookNowButton({ onClick, disabled, full }: { onClick: () => void; disabled?: boolean; full?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md px-4 py-1.5 text-[11px] font-bold uppercase tracking-wide shadow-sm transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] active:scale-95 ${
        disabled
          ? "cursor-not-allowed bg-gray-300 text-gray-500 shadow-none"
          : "bg-gold text-gold-foreground hover:brightness-95"
      } ${full ? "w-full" : "whitespace-nowrap"}`}
    >
      {disabled ? "Sold Out" : "Book Now"}
    </button>
  );
}

function FareValue({ priceText, priceIsNumeric }: { priceText: string; priceIsNumeric: boolean }) {
  if (priceIsNumeric) return <span className="text-[15px] font-black tabular-nums text-gold">{formatFare(priceText)}</span>;
  return <span className="text-[10.5px] font-black uppercase leading-tight tracking-wide text-error">{priceText}</span>;
}

function FilterPill({ active, onClick, children, variant = "origin" }: { active: boolean; onClick: () => void; children: React.ReactNode; variant?: "origin" | "dest" }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-8 items-center justify-center rounded-full border px-4 text-xs font-bold uppercase tracking-wide transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] active:scale-95 ${
        active
          ? "border-gold bg-gold text-gold-foreground shadow-sm shadow-gold/30"
          : "border-gray-300 bg-white text-gray-700 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-sm"
      }`}
    >
      {children}
    </button>
  );
}


const URDU_CITIES: Record<string, string> = {
  KARACHI: "کراچی", LAHORE: "لاہور", ISLAMABAD: "اسلام آباد", MULTAN: "ملتان",
  PESHAWAR: "پشاور", QUETTA: "کوئٹہ", FAISALABAD: "فیصل آباد", SIALKOT: "سیالکوٹ",
  JEDDAH: "جدہ", MADINAH: "مدینہ", RIYADH: "ریاض", DAMMAM: "دمام",
  DUBAI: "دبئی", ABUDHABI: "ابوظہبی", SHARJAH: "شارجہ", DOHA: "دوحہ",
  MUSCAT: "مسقط", KUWAIT: "کویت", BAHRAIN: "بحرین", ISTANBUL: "استنبول",
};
function urduRoute(from: string, to: string) {
  const f = URDU_CITIES[from.toUpperCase().replace(/[^A-Z]/g, "")] ?? from;
  const t = URDU_CITIES[to.toUpperCase().replace(/[^A-Z]/g, "")] ?? to;
  return `${f} ${t}`;
}

type Pax = { title: string; first: string; last: string; passport: string; dob: string; passport_date: string; passport_expiry: string };
type Slot = "passport";


/**
 * Split a fare's flight_details text into bookable options — one per travel
 * DATE. Connecting legs (and any leg that carries the same date, or no date at
 * all) are never treated as a separate flight; they stay inside the option of
 * the date they belong to.
 */
function splitFlightOptions(details: string): string[] {
  const raw = (details || "").split(/\s*\|\s*|\n+/).map((s) => s.trim()).filter(Boolean);
  if (raw.length <= 1) return raw.length ? raw : [];
  const dateOf = (s: string) => {
    const m = s
      .toUpperCase()
      .match(/\b(\d{1,2})\s*[-\/ ]?\s*(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\b/);
    return m ? `${m[1]}${m[2]}` : null;
  };
  const groups: { date: string | null; segs: string[] }[] = [];
  for (const seg of raw) {
    const d = dateOf(seg);
    const last = groups[groups.length - 1];
    // No date on this leg, or same date as the current group → same itinerary.
    if (last && (d === null || last.date === null || d === last.date)) {
      last.segs.push(seg);
      if (last.date === null) last.date = d;
    } else {
      groups.push({ date: d, segs: [seg] });
    }
  }
  return groups.map((g) => g.segs.join(" | "));
}


type FlightOption = { key: string; fare: Fare; detail: string };

/**
 * Business rule: "UMRAH" is shown only for RETURN fares whose route includes
 * Jeddah (JED) or Medinah (MED). Shared with the public site and admin panel.
 */

/** Forced category for a qualifying fare, otherwise null (existing logic applies). */
function forcedCategory(f: Fare): string | null {
  return umrahCategoryLabel(f);
}

/** Category label to display / submit — forced rule first, then existing data. */
function effectiveCategory(f: Fare): string {
  const forced = forcedCategory(f);
  if (forced) return forced;
  // Never surface a stale "UMRAH" label on one-way / non-JED-MED fares.
  return String(f.category ?? "")
    .toUpperCase()
    .replace(/JEDDAH|SELF GROUP|UMRAH|UMARH/g, "")
    .trim();
}


function BookingModal(props: { fare: Fare; onClose: () => void; sold: Record<string, number> }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === "undefined") return null;
  return createPortal(<BookingModalBody {...props} />, document.body);
}

function BookingModalBody({ fare, onClose, sold }: { fare: Fare; onClose: () => void; sold: Record<string, number> }) {
  const navigate = useNavigate();
  const isSelfGroup = (fare.group_type ?? "").toLowerCase() === "self";
  const totalSeats = parseSeatsTotal(fare.seats);
  // Subtract sold counts from total to get available. sold[fare.id] is correctlyIsolated by unique fare_id
  const availableSeats = totalSeats > 0 ? Math.max(totalSeats - (sold[fare.id] ?? 0), 0) : 0;
  const bookingSeatLimit = isSelfGroup ? availableSeats : 200;

  // Only the clicked fare row is bookable here — sibling rows (other dates on
  // the same sector) are separate fares with their own Book Now button.
  const options = useMemo<FlightOption[]>(() => {
    const base = fare.flight_details
      ?? `${fare.flight_date ?? ""} ${fare.origin_code} ${fare.destination_code}${fare.depart_time ? ` ${fare.depart_time}` : ""}${fare.arrive_time ? ` ${fare.arrive_time}` : ""}${fare.flight_number ? ` ${fare.flight_number}` : ""}`;
    const parts = splitFlightOptions(base);
    const list = parts.length ? parts : [base];
    return list.map((detail, i) => ({ key: `${fare.id}:${i}`, fare, detail }));
  }, [fare]);


  const [chosenKey, setChosenKey] = useState<string | null>(
    options.length <= 1 ? (options[0]?.key ?? `${fare.id}:0`) : null,
  );
  const chosen = options.find((o) => o.key === chosenKey);
  const selected = chosen?.fare ?? fare;

  const [pax, setPax] = useState<Pax[]>([{ title: "Mr", first: "", last: "", passport: "", dob: "", passport_date: "", passport_expiry: "" }]);
  const [bookerInfo, setBookerInfo] = useState({ name: "", phone: "", email: "" });



  

  const [passports, setPassports] = useState<File[]>([]);
  const [fullGroupMode, setFullGroupMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const notify = useServerFn(notifyBookingCreated);

  const [otpOpen, setOtpOpen] = useState(false);
  const [otpChallenge, setOtpChallenge] = useState("");
  const [otpMasked, setOtpMasked] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpErr, setOtpErr] = useState<string | null>(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [otpLeft, setOtpLeft] = useState(0);
  const [confirming, setConfirming] = useState(false);

  const requestOtpFn = useServerFn(requestBookingOtp);
  const resendOtpFn = useServerFn(resendBookingOtp);
  const verifyOtpFn = useServerFn(verifyBookingOtp);
  const createBookingFn = useServerFn(createVerifiedBooking);

  useEffect(() => {
    if (!otpOpen || !otpExpiresAt) return;
    const tick = () => setOtpLeft(Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [otpOpen, otpExpiresAt]);

  async function sendOtp(mode: "start" | "resend") {
    setOtpBusy(true);
    setOtpErr(null);
    try {
      const res = mode === "start" ? await requestOtpFn({ data: undefined }) : await resendOtpFn({ data: undefined });
      if (!res.ok) throw new Error(res.error ?? "Could not send the verification code.");
      setOtpChallenge(res.challenge);
      setOtpMasked(res.maskedEmail);
      setOtpCode("");
      setOtpExpiresAt(Date.now() + res.expiresInSeconds * 1000);
      setOtpOpen(true);
    } catch (e: any) {
      const message = e?.message ?? "Could not send the verification code.";
      if (mode === "start") setErr(message); else setOtpErr(message);
    } finally {
      setOtpBusy(false);
    }
  }

  // Masked fare text is the only value the Book Fare form may show/use.
  const shownPrice = maskedPriceText(selected);
  const priceIsNumeric = /\d/.test(shownPrice || "");
  const details = chosen?.detail
    ?? selected.flight_details
    ?? `${selected.flight_date} ${selected.origin_code} ${selected.destination_code}${selected.depart_time ? ` ${selected.depart_time}` : ""}${selected.arrive_time ? ` ${selected.arrive_time}` : ""}${selected.flight_number ? ` ${selected.flight_number}` : ""}`;

  function pick(slot: Slot, e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []).slice(0, 10);
    if (slot === "passport") setPassports(list);
  }


  function updPax(i: number, k: keyof Pax, v: string) {
    setPax((p) => p.map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));
  }

  const priceMatch = (shownPrice || "").match(/(?:PKR\s*)?(\d{1,3}(?:,\d{3})+|\d{3,})/i);
  const priceVal = priceMatch ? Number(priceMatch[1].replace(/,/g, "")) : null;
  const displayFare = priceVal !== null && Number.isFinite(priceVal)
    ? `PKR ${priceVal.toLocaleString()}`
    : shownPrice || "FARE ON WHATSAPP";
  const totalCost = priceVal !== null && Number.isFinite(priceVal) ? priceVal * pax.length : null;
  const displayTotal = totalCost !== null ? `PKR ${totalCost.toLocaleString()}` : displayFare;


  async function uploadGroup(uid: string, files: File[], kind: Slot) {
    const out: { name: string; path: string; size: number; type: string; kind: Slot }[] = [];
    for (const file of files.slice(0, 10)) {
      const safe = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${uid}/${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safe}`;
      const { error } = await supabase.storage.from("booking-attachments").upload(path, file, {
        upsert: false, contentType: file.type || undefined,
      });
      if (error) throw new Error(error.message);
      out.push({ name: file.name, path, size: file.size, type: file.type, kind });
    }
    return out;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    const names = pax
      .map((p) => `${p.title} ${p.first.trim()} ${p.last.trim()}`.trim().toUpperCase())
      .filter((n) => n.length > 3);

    if (names.length !== pax.length) return setErr("Please enter names for every passenger.");
    if (!fullGroupMode && passports.length === 0) return setErr("Passport copies are mandatory — please upload at least one file.");

    if (!confirming) {
      setConfirming(true);
      return;
    }

    const total = parseSeatsTotal(selected.seats);
    const soldCount = sold[selected.id] ?? 0;
    const available = total > 0 ? Math.max(total - soldCount, 0) : 0;

    if (isSelfGroup && pax.length > available) {
      return setErr(`Only ${available} seat${available === 1 ? "" : "s"} available for this fare.`);
    }

    // Booking stays pending until the emailed OTP is verified.
    await sendOtp("start");
  }

  async function finalizeBooking(grant: string) {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const { data: userRes, error: userErr } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (userErr || !uid) throw new Error("Your session expired — please sign in again.");
      const { data: profile } = await supabase
        .from("agents")
        .select("country_code, cell_number")
        .eq("user_id", uid)
        .maybeSingle();
      const agentPhone = profile
        ? `${(profile as any).country_code ?? ""} ${(profile as any).cell_number ?? ""}`.trim()
        : "";
      const attachments = [
        ...(await uploadGroup(uid, passports, "passport")),
      ];
      const res = await createBookingFn({
        data: {
          grant,
          fare_id: selected.id,
          fare_snapshot: { ...selected, category: forcedCategory(selected) ?? selected.category, flight_details: details, fare_on_demand: (selected as any).fare_on_demand },
          seats: pax.length,
          passenger_names: pax.map(p => `${p.first} ${p.last} | ${p.passport} | ${p.dob} | ${p.passport_date} | ${p.passport_expiry}`.trim()).join("\n"),
          contact_phone: agentPhone,
          attachments,
        },
      });

      if (!res.ok) throw new Error(res.error);

      const bookingId = res.bookingId;
      if (bookingId) {
        try {
          await notify({ data: { bookingId } });
        } catch (err) {
          console.error("Notification error:", err);
        }
      }

      setOtpOpen(false);
      setMsg("Booking confirmed and sent to our team. Opening All Group Bookings…");
      setTimeout(() => {
        onClose();
        navigate({ to: "/agent/bookings" });
      }, 1500);
    } catch (e: any) {
      setOtpErr(e.message ?? "Failed to submit");
    } finally {
      setBusy(false);
    }
  }

  if (otpOpen) {
    const expired = otpLeft <= 0;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm rounded-2xl bg-background p-6 shadow-2xl ring-1 ring-gold/30">
          <div className="mb-6 text-center">
            <h3 className="font-sans text-xl font-bold text-navy">Email Verification</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Enter the 6-digit code we sent to <b>{otpMasked}</b> to complete this booking.
            </p>
            <p className={`mt-2 text-[11px] font-bold uppercase tracking-wider ${expired ? "text-error" : "text-muted-foreground"}`}>
              {expired
                ? "Code expired — please resend"
                : `Expires in ${String(Math.floor(otpLeft / 60)).padStart(2, "0")}:${String(otpLeft % 60).padStart(2, "0")}`}
            </p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full rounded-lg border border-border bg-card px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-gold"
            />
            {otpErr && <p className="text-center text-xs font-semibold text-error">{otpErr}</p>}
            <button
              onClick={async () => {
                setOtpBusy(true);
                setOtpErr(null);
                try {
                  const res = await verifyOtpFn({ data: { challenge: otpChallenge, code: otpCode } });
                  if (!res.ok) throw new Error(res.error);
                  await finalizeBooking(res.grant);
                } catch (e: any) {
                  setOtpErr(e.message ?? "Invalid code.");
                } finally {
                  setOtpBusy(false);
                }
              }}
              disabled={otpBusy || busy || expired || otpCode.length < 6}
              className="w-full rounded-full bg-gold py-3 text-sm font-black uppercase tracking-wider text-gold-foreground shadow-md hover:opacity-90 disabled:opacity-50"
            >
              {otpBusy || busy ? "Verifying…" : "Verify & Confirm Booking"}
            </button>
            <button
              onClick={() => sendOtp("resend")}
              disabled={otpBusy || busy}
              className="w-full text-xs font-bold uppercase tracking-wider text-navy hover:text-gold disabled:opacity-50"
            >
              Resend OTP
            </button>
            <button
              onClick={() => { setOtpOpen(false); setOtpErr(null); }}
              disabled={otpBusy || busy}
              className="w-full text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-navy"
            >
              ← Back to Details
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-0 backdrop-blur-sm sm:p-4">
      <div className="flex h-[100dvh] w-full max-w-[1100px] flex-col overflow-hidden animate-premium-scale bg-background shadow-2xl ring-1 ring-gold/30 sm:h-auto sm:max-h-[94vh] sm:rounded-2xl">
        <div className="sticky top-0 z-30 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-white px-4 py-3 shadow-sm sm:px-6 sm:py-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 min-w-[64px] max-w-[100px] px-2.5 items-center justify-center overflow-hidden rounded-lg border border-border bg-white shadow-xs">
              <AirlineLogo name={selected.airline} height={36} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-navy">Book Fare</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">{selected.airline || "Selected flight"}</p>
            </div>
          </div>
          <div className="ml-auto" />
          {chosen && options.length > 1 && (
            <button
              type="button"
              onClick={() => setChosenKey(null)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-[10px] font-bold uppercase text-navy shadow-sm hover:bg-secondary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Change flight</span>
            </button>
          )}
          <button onClick={onClose} aria-label="Close booking form" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
            <X className="h-5 w-5" />
          </button>
        </div>


        {!chosen ? (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-6">
            <div>
              <p className="font-sans text-lg font-bold text-foreground">Which date / flight do you want to book?</p>
              <p className="text-[11.5px] text-muted-foreground">
                {options.length} options available on {selected.origin_code} → {selected.destination_code}. Connecting itineraries are shown as one option.
              </p>
            </div>
            <div className="space-y-2">
              {options.map((o, i) => {
                const legs = o.detail.split(/\s*\|\s*/).filter(Boolean);
                const isReturn = isReturnFare(o.fare);
                const forced = forcedCategory(o.fare);
                return (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setChosenKey(o.key)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:border-gold hover:bg-gold/10"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-black text-navy-foreground">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-black uppercase tracking-wider text-navy">
                        {o.fare.airline} · {o.fare.origin_code} → {o.fare.destination_code}
                        {forced && <span className="ml-2 text-gold font-bold">(CATEGORY UMRAH)</span>}
                        {legs.length > 1 && !isReturn && <span className="ml-2 rounded bg-navy/10 px-1.5 py-0.5 text-[9.5px] tracking-wide">Connecting · {legs.length} legs</span>}
                      </span>
                      <span className="mt-1 block whitespace-pre-line font-sans tabular-nums text-[12px] leading-snug text-foreground">
                        {legs.join("\n")}
                      </span>
                      <span className="mt-1 block text-[10.5px] font-semibold text-muted-foreground">
                        Fare: <span className="font-black text-gold">{(() => { const pt = maskedPriceText(o.fare); return /\d/.test(pt || "") ? formatFare(pt) : pt; })()}</span>
                        {" · Baggage: "}{o.fare.baggage ?? "—"}
                      </span>
                    </span>
                    <span className="shrink-0 text-lg text-gold">→</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col overflow-hidden bg-secondary/40">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {/* Auto-filled flight summary */}
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              <div className="space-y-3 md:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-border bg-secondary/50 px-3 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      {selected.origin.toUpperCase()} <span className="text-muted-foreground">→</span> {selected.destination.toUpperCase()}
                    </div>
                    <div className="mt-1 text-[11px] font-medium uppercase text-muted-foreground">
                      {selected.origin_code} {selected.destination_code}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[9px] font-medium uppercase text-muted-foreground">Seats Available</div>
                    <div className="mt-0.5 text-sm font-semibold text-foreground">
                      {isSelfGroup ? (availableSeats > 0 ? availableSeats : "Sold") : (totalSeats > 0 ? availableSeats : "Optional")}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Flight Details</div>
                <div className="space-y-1.5">
                  <div className="whitespace-pre-line border-l-2 border-gold/30 pl-2 font-sans tabular-nums text-sm font-semibold leading-relaxed text-foreground">
                    {details.split(/\s*\|\s*/).join('\n')}
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-[11px]">
                  {selected.flight_number && (
                    <div><span className="text-muted-foreground">Flight: </span><span className="text-foreground">{selected.flight_number}</span></div>
                  )}
                  {selected.baggage && (
                    <div><span className="text-muted-foreground">Baggage: </span><span className="text-foreground">{selected.baggage}</span></div>
                  )}
                  {selected.meal && (
                    <div><span className="text-muted-foreground">Meal: </span><span className="text-foreground">{selected.meal}</span></div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4 md:block md:space-y-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-gray-400">Price/Seat</div>
                  <div className="text-sm font-black text-navy">{displayFare}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-gray-400">Total Price</div>
                  <div className="text-lg font-black text-gold">{displayTotal}</div>
                </div>
              </div>
            </div>
          </div>








          {/* Main Tables */}
          <div className="space-y-6">

            {fullGroupMode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/30 bg-gold/5 px-4 py-3">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-gold">Group Booking — passport copies optional</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    You may upload one PDF covering all {pax.length} seat{pax.length === 1 ? "" : "s"} instead of a copy per passenger.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-gold bg-white px-3 py-2 text-[10px] font-black uppercase tracking-wider text-gold hover:bg-gold hover:text-gold-foreground">
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setPassports([f]);
                    }}
                  />
                  {passports.length > 0 ? `Attached: ${passports[0].name}` : "Upload PDF (all seats)"}
                </label>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
              <table className="w-full min-w-[800px] border-collapse bg-white text-xs">
                <thead className="bg-secondary text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left w-12">Sr#</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left w-20">Title</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Given Name</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Sur Name</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Passport#</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Date of Birth</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Passport issue Date</th>
                    <th className="border-b border-r border-gray-200 px-2 py-2 text-left">Passport Expiry</th>
                    <th className="border-b border-gray-200 px-2 py-2 text-left">Passport Copy{fullGroupMode ? "" : "*"}</th>
                  </tr>
                </thead>
                <tbody>
                  {pax.map((p, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="border-b border-r border-gray-200 px-2 py-2 text-center align-middle font-bold text-gray-500">
                        {i + 1}
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <select 
                          value={p.title} 
                          onChange={(e) => updPax(i, "title", e.target.value)}
                          className="w-full rounded border-none bg-transparent px-1 py-1 outline-none"
                        >
                          <option>Mr</option>
                          <option>Ms</option>
                          <option>Mrs</option>
                          <option>Mstr</option>
                        </select>
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          required 
                          value={p.first} 
                          onChange={(e) => updPax(i, "first", e.target.value)}
                          className="w-full border-none bg-transparent px-2 py-1 uppercase outline-none" 
                          placeholder="Given Name"
                        />
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          required 
                          value={p.last} 
                          onChange={(e) => updPax(i, "last", e.target.value)}
                          className="w-full border-none bg-transparent px-2 py-1 uppercase outline-none" 
                          placeholder="Sur Name"
                        />
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          value={p.passport} 
                          onChange={(e) => updPax(i, "passport", e.target.value)}
                          className="w-full border-none bg-transparent px-2 py-1 uppercase outline-none" 
                          placeholder="Passport#"
                        />
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          type="text"
                          placeholder="DD-MM-YYYY"
                          value={p.dob || ""} 
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9-]/g, "");
                            updPax(i, "dob", val);
                          }}
                          onBlur={(e) => {
                            const raw = e.target.value.replace(/\D/g, "");
                            if (raw.length === 8) {
                              const d = raw.slice(0, 2);
                              const m = raw.slice(2, 4);
                              const y = raw.slice(4, 8);
                              updPax(i, "dob", `${d}-${m}-${y}`);
                            }
                          }}
                          className="w-full border-none bg-transparent px-2 py-1 outline-none" 
                        />
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          type="text"
                          placeholder="DD-MM-YYYY"
                          value={p.passport_date || ""} 
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9-]/g, "");
                            updPax(i, "passport_date", val);
                          }}
                          onBlur={(e) => {
                            const raw = e.target.value.replace(/\D/g, "");
                            if (raw.length === 8) {
                              const d = raw.slice(0, 2);
                              const m = raw.slice(2, 4);
                              const y = raw.slice(4, 8);
                              updPax(i, "passport_date", `${d}-${m}-${y}`);
                            }
                          }}
                          className="w-full border-none bg-transparent px-2 py-1 outline-none" 
                        />
                      </td>
                      <td className="border-b border-r border-gray-200 px-1 py-1">
                        <input 
                          type="text"
                          placeholder="DD-MM-YYYY"
                          value={p.passport_expiry || ""} 
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9-]/g, "");
                            updPax(i, "passport_expiry", val);
                          }}
                          onBlur={(e) => {
                            const raw = e.target.value.replace(/\D/g, "");
                            if (raw.length === 8) {
                              const d = raw.slice(0, 2);
                              const m = raw.slice(2, 4);
                              const y = raw.slice(4, 8);
                              updPax(i, "passport_expiry", `${d}-${m}-${y}`);
                            }
                          }}
                          className="w-full border-none bg-transparent px-2 py-1 outline-none" 
                        />
                      </td>
                      <td className="border-b border-gray-200 px-1 py-1">
                        {fullGroupMode ? (
                          <span className="text-[9px] font-semibold text-muted-foreground">
                            {passports.length > 0 ? "✓ Covered by group PDF" : "Optional"}
                          </span>
                        ) : (
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setPassports(prev => [...prev, f]);
                            }}
                            className="w-full text-[9px]"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
          </div>






          {err && <p className="rounded-lg border border-error bg-error-soft px-3 py-2 text-sm font-semibold text-error">{err}</p>}
          {msg && <p className="rounded-lg border border-success bg-success-soft px-3 py-2 text-sm font-semibold text-success">{msg}</p>}

          </div>

          <div className="z-20 shrink-0 border-t border-gray-200 bg-secondary/95 px-4 py-3 shadow-[0_-8px_24px_var(--shadow-color)] backdrop-blur-sm sm:px-6 sm:py-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-white p-1 shadow-sm" aria-label="Number of seats">
                <button
                  type="button"
                  aria-label="Remove one seat"
                  onClick={() => setPax((p) => p.slice(0, Math.max(1, p.length - 1)))}
                  disabled={pax.length <= 1}
                  className="flex h-11 w-11 items-center justify-center rounded-md text-navy hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-20 text-center text-xs text-foreground"><strong className="text-base">{pax.length}</strong><br />Seat{pax.length === 1 ? "" : "s"}</span>
                <button
                  type="button"
                  aria-label="Add one seat"
                  onClick={() => {
                    if (pax.length < bookingSeatLimit) {
                      setPax((p) => [...p, { title: "Mr", first: "", last: "", passport: "", dob: "", passport_date: "", passport_expiry: "" }]);
                    }
                  }}
                  disabled={pax.length >= bookingSeatLimit}
                  className="flex h-11 w-11 items-center justify-center rounded-md bg-navy text-navy-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="text-right text-[10px] text-muted-foreground">
                <span className="block uppercase">Booking total</span>
                <span className="text-sm font-bold text-gold">{displayTotal}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
            {isSelfGroup ? (
              <button
                type="button"
                disabled={busy || availableSeats <= 0}
                onClick={() => {
                  const arr = [];
                  for (let i = 0; i < availableSeats; i++) {
                    arr.push({ title: "Mr", first: `PAX ${i + 1}`, last: "SEAT", passport: "", dob: "", passport_date: "", passport_expiry: "" });
                  }
                  setPax(arr);
                  setFullGroupMode(true);
                  setPassports([]);
                }}
                className="rounded-md border border-gold bg-gold/10 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-gold hover:bg-gold hover:text-gold-foreground transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] disabled:opacity-40"
              >
                Book Full Group
              </button>
            ) : (
              <span />
            )}


            <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
              {confirming ? (
                <div className="w-full rounded-xl border border-gold/40 bg-gold/10 p-3 shadow-sm sm:w-auto">
                  <div className="mb-3 flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-black uppercase text-navy">Verify your details</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">Check every passenger before requesting the secure code.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setConfirming(false)}
                      className="rounded-md bg-gold px-4 py-2.5 text-[10px] font-black uppercase text-gold-foreground shadow-sm transition hover:brightness-95"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busy || otpBusy}
                      className="rounded-md bg-gold px-4 py-2.5 text-[10px] font-black uppercase text-gold-foreground shadow-sm transition hover:brightness-95 disabled:opacity-50"
                    >
                      {otpBusy ? "Sending OTP…" : "Confirm & Send OTP"}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={busy}
                    className="min-h-11 flex-1 rounded border border-navy/20 bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-navy shadow-sm hover:bg-secondary transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] disabled:opacity-50 sm:flex-none sm:px-6"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-11 flex-1 rounded bg-gold px-4 py-2.5 text-xs font-black uppercase tracking-wider text-gold-foreground shadow-lg hover:brightness-95 transition-all duration-[var(--duration-base)] ease-[var(--ease-premium)] disabled:opacity-50 sm:flex-none sm:px-8"
                  >
                    Confirm Booking
                  </button>
                </>
              )}
            </div>
            </div>

          </div>


        </form>
        )}

      </div>
    </div>
  );
}

function FileSlot({
  title, hint, files, onPick, required,
}: {
  title: string; hint: string; files: File[]; required?: boolean;
  onPick: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/60 p-3">
      <div className="flex items-baseline justify-between">
        <label className="text-[11px] font-bold uppercase tracking-wider text-[color:var(--ledger-brown)]">
          {title}{required ? " *" : ""}
        </label>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{hint}</span>
      </div>
      <input
        type="file"
        accept="image/*,application/pdf"
        multiple
        onChange={onPick}
        className="mt-2 block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-xs file:font-bold file:uppercase file:tracking-wide file:text-navy-foreground hover:file:opacity-90"
      />
      {files.length > 0 && (
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between rounded border border-border bg-background px-2 py-1 text-[10.5px]">
              <span className="truncate">📎 {f.name}</span>
              <span className="ml-2 shrink-0 text-muted-foreground">{Math.round(f.size / 1024)} KB</span>
            </li>
          ))}
        </ul>
      )}
      {files.length >= 10 && (
        <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-warning">Max 10 files reached.</p>
      )}
    </div>
  );
}

