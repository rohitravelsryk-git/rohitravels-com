import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Ticket, FileSpreadsheet, FileDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { downloadCsv, printPdf } from "@/lib/voucher-export";
import { Button } from "@/components/ui/button";

import { listVouchers, type PublicVoucher } from "@/lib/vouchers.functions";
import { daysUntil, statusFor, daysPill, displayExpiry } from "./admin.vouchers";

const vouchersQuery = queryOptions({
  queryKey: ["vouchers"],
  queryFn: () => listVouchers(),
});

export const Route = createFileRoute("/discount-vouchers")({
  head: () => ({
    meta: [
      { title: "Discount Vouchers — Rohi International Travels" },
      { name: "description", content: "Live discount voucher inventory with airline, PNR expiry, days left and status." },
      { property: "og:title", content: "Discount Vouchers — Rohi International Travels" },
      { property: "og:description", content: "Real-time discount voucher availability with expiry and status. Book on WhatsApp 0305 6622988." },
      { property: "og:url", content: "https://rohitravels.com/discount-vouchers" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/discount-vouchers" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vouchersQuery),
  component: VouchersPage,
  errorComponent: ({ error }) => (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-destructive">{error instanceof Error ? error.message : String(error)}</p>
      <button
        type="button"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        onClick={() => window.location.reload()}
      >
        Try again
      </button>
    </div>
  ),
  notFoundComponent: () => <div className="p-6">Not found.</div>,
});

function VouchersPage() {
  const { data: vouchers } = useSuspenseQuery(vouchersQuery);
  const [q, setQ] = useState("");

  const rows: PublicVoucher[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return vouchers;
    return vouchers.filter((v) =>
      [v.passenger_name, v.expiry_date, v.airline].join(" ").toLowerCase().includes(t),
    );
  }, [vouchers, q]);

  function exportData() {
    return {
      title: "Discount Vouchers",
      headers: ["Sr", "Passenger Name", "Airline", "PNR Expiry", "Days Left", "Status"],
      rows: rows.map((v, i) => {
        const days = daysUntil(v.expiry_date);
        return [
          i + 1,
          v.passenger_name || "",
          v.airline || "",
          displayExpiry(v.expiry_date),
          days == null ? "—" : days,
          statusFor(days).label,
        ];
      }),
    };
  }


  return (
    <div className="rohi-public-page min-h-screen bg-white animate-premium-fade">
      <section className="-mt-px border-b border-black/10 bg-white text-[#171717]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-14">
          <div className="flex items-center gap-3 text-[#B83D2B]">
            <Ticket className="h-6 w-6" />
            <span className="text-[12px] font-semibold tracking-[0.08em]">Voucher Availability</span>
          </div>
          <h1 className="mt-3 font-sans text-[36px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px] md:text-[52px]">Discount Vouchers</h1>
          <p className="mt-3 max-w-2xl text-[#555555]">
            Check current voucher availability, airlines, expiry dates and status.
          </p>
        </div>
      </section>

      <motion.section
        className="mx-auto max-w-7xl px-4 py-8"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex justify-end">
          <div className="ml-auto flex w-full flex-col items-stretch justify-end gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72 lg:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search vouchers…"
                className="h-11 w-full rounded-md border border-black/15 bg-white pl-9 pr-3 text-sm shadow-sm outline-none transition-colors focus:border-[#C94B35] focus:ring-2 focus:ring-[#C94B35]/20"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => downloadCsv(exportData())}
                title="Download as Excel / Google Sheets"
              >
                <FileSpreadsheet /> Excel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => printPdf(exportData())}
                title="Download as PDF"
              >
                <FileDown /> PDF
              </Button>
            </div>
          </div>
        </div>

        <motion.div
          className="mt-4 overflow-x-auto rounded-xl border border-black/10 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.05)]"
          initial={{ opacity: 0, scale: 0.995 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.08, duration: 0.4 }}
        >
          <table className="w-full min-w-max table-auto text-sm">
            <thead className="bg-[#171717] text-[11px] font-semibold tracking-[0.04em] text-white">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-left">Sr</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left">Passenger Name</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left">Airline</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left">PNR Expiry</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-center">Days Left</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((v, i) => {
                  const days = daysUntil(v.expiry_date);
                  const st = statusFor(days);
                  return (
                    <motion.tr
                      layout
                      key={v.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(i * 0.025, 0.2) }}
                      className={`${i % 2 === 0 ? "bg-background" : "bg-secondary/40"} border-b border-border/60 transition-colors last:border-b-0 hover:bg-accent/5`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-sans tabular-nums text-[13px] text-muted-foreground">{i + 1}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[13px] font-medium">{v.passenger_name || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[13px]">{v.airline || "Air Arabia / FlyJinnah"}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-sans tabular-nums text-xs">{displayExpiry(v.expiry_date)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <span className={`inline-flex min-w-8 items-center justify-center rounded-md px-2 py-0.5 text-[11px] ${daysPill(days)}`}>
                          {days == null ? "—" : days}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-center">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    {vouchers.length === 0 ? "No vouchers available." : "No vouchers match your search."}
                  </td>
                </tr>
              )}


            </tbody>
          </table>
        </motion.div>
      </motion.section>
    </div>
  );
}
