/** Date ranges for admin manager views. All boundaries are IST midnights, `to` exclusive. */
export type RangePreset = "all" | "this-month" | "last-month" | "30d" | "custom";
export type Range = { from: string; to: string; preset: RangePreset; label: string };

const IST = 5.5 * 3600_000;
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
/** UTC ms of IST midnight for an IST calendar date. */
const istMidnight = (y: number, m: number, d: number) => Date.UTC(y, m, d) - IST;
const ymd = /^(\d{4})-(\d{2})-(\d{2})$/;

function monthRange(now: Date, offset: number, preset: RangePreset): Range {
  const ist = new Date(now.getTime() + IST);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth() + offset;
  const from = istMidnight(y, m, 1);
  const label = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(from);
  return { from: iso(from), to: iso(istMidnight(y, m + 1, 1)), preset, label };
}

const ALL: Range = { from: "1970-01-01T00:00:00.000Z", to: "9999-12-31T00:00:00.000Z", preset: "all", label: "All time" };

export function parseRange(q: { r?: string; from?: string; to?: string }, now = new Date()): Range {
  if (q.r === "this-month") return monthRange(now, 0, "this-month");
  if (q.r === "last-month") return monthRange(now, -1, "last-month");
  if (q.r === "30d") {
    const ist = new Date(now.getTime() + IST);
    const to = istMidnight(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1);
    return { from: iso(to - 30 * DAY), to: iso(to), preset: "30d", label: "Last 30 days" };
  }
  if (q.r === "custom") {
    const a = ymd.exec(q.from ?? "");
    const b = ymd.exec(q.to ?? "");
    if (a && b) {
      const from = istMidnight(+a[1], +a[2] - 1, +a[3]);
      const to = istMidnight(+b[1], +b[2] - 1, +b[3] + 1);
      if (Number.isFinite(from) && Number.isFinite(to) && from < to) {
        return { from: iso(from), to: iso(to), preset: "custom", label: `${q.from} → ${q.to}` };
      }
    }
  }
  return ALL;
}

/** "YYYY-MM" (IST) of the range start: the payroll month. All time → the current month. */
export function rangeMonth(r: Range, now = new Date()): string {
  const d = new Date((r.preset === "all" ? now.getTime() : new Date(r.from).getTime()) + IST);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
