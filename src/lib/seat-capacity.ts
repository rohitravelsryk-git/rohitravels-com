/** Total seats from a fare's seats text: "12 of 40" / "12/40" -> 40, "40 seats" -> 40, empty -> 0. */
export function seatsTotal(seats: string | null | undefined): number {
  if (!seats) return 0;
  const m = String(seats).match(/(\d+)\s*(?:out of|of|\/)\s*(\d+)/i);
  if (m) return parseInt(m[2] ?? "0", 10) || 0;
  const n = parseInt(String(seats).replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

/** Seats still bookable once held requests and issued tickets are taken off the total. */
export function seatsAvailable(total: number, taken: number): number {
  return total > 0 ? Math.max(total - taken, 0) : 0;
}
