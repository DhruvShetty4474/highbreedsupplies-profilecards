import { describe, expect, it } from "vitest";
import { liveActivationCode } from "@/lib/card-code";

const now = Date.parse("2026-12-10T12:00:00Z");
const base = { manager_code_at: "2026-12-10T11:00:00Z", activation_code: "AB12CD" };

describe("liveActivationCode", () => {
  it("shows an unexpired, unused code", () => {
    expect(liveActivationCode({ ...base, code_expires_at: "2026-12-10T12:30:00Z" }, now)).toBe("AB12CD");
  });
  it("hides an expired code", () => {
    expect(liveActivationCode({ ...base, code_expires_at: "2026-12-10T11:59:59Z" }, now)).toBeNull();
  });
  it("hides a used code and one never generated", () => {
    expect(liveActivationCode({ ...base, activated_at: "2026-12-10T11:30:00Z" }, now)).toBeNull();
    expect(liveActivationCode({ activation_code: "AB12CD" }, now)).toBeNull();
  });
  it("hides an old manager code that was saved without an expiry time", () => {
    expect(liveActivationCode({ ...base, code_expires_at: null }, now)).toBeNull();
    expect(liveActivationCode({ ...base }, now)).toBeNull();
  });
});
