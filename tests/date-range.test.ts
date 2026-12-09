import { describe, expect, it } from "vitest";
import { parseRange, rangeMonth } from "@/lib/date-range";

const now = new Date("2026-12-10T10:00:00Z");

describe("parseRange", () => {
  it("defaults to this month in IST", () => {
    const r = parseRange({}, now);
    expect(r.preset).toBe("this-month");
    expect(r.from).toBe("2026-11-30T18:30:00.000Z");
    expect(r.to).toBe("2026-12-31T18:30:00.000Z");
  });
  it("last month", () => {
    const r = parseRange({ r: "last-month" }, now);
    expect(r.from).toBe("2026-10-31T18:30:00.000Z");
    expect(r.to).toBe("2026-11-30T18:30:00.000Z");
  });
  it("last 30 days ends tomorrow IST", () => {
    const r = parseRange({ r: "30d" }, now);
    expect(r.to).toBe("2026-12-10T18:30:00.000Z");
    expect(r.from).toBe("2026-11-10T18:30:00.000Z");
  });
  it("custom range, to inclusive of the day", () => {
    const r = parseRange({ r: "custom", from: "2026-12-01", to: "2026-12-05" }, now);
    expect(r.from).toBe("2026-11-30T18:30:00.000Z");
    expect(r.to).toBe("2026-12-05T18:30:00.000Z");
  });
  it("garbage or reversed falls back to this month", () => {
    expect(parseRange({ r: "custom", from: "nope", to: "x" }, now).preset).toBe("this-month");
    expect(parseRange({ r: "custom", from: "2026-12-09", to: "2026-12-01" }, now).preset).toBe("this-month");
    expect(parseRange({ r: "weird" }, now).preset).toBe("this-month");
  });
  it("rangeMonth uses IST month of start", () => {
    expect(rangeMonth(parseRange({}, now))).toBe("2026-12");
    expect(rangeMonth(parseRange({ r: "last-month" }, now))).toBe("2026-11");
  });
});
