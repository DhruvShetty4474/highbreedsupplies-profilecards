import { expect, it } from "vitest";
import { normaliseCardId } from "@/lib/cards";

it("card numbers: full or short", () => {
  expect(normaliseCardId("1")).toBe("HB000001");
  expect(normaliseCardId("10")).toBe("HB000010");
  expect(normaliseCardId("hb214")).toBe("HB000214");
  expect(normaliseCardId("HB000221")).toBe("HB000221");
  expect(normaliseCardId("HB 7")).toBe("HB000007");
  expect(normaliseCardId("0")).toBeNull();
  expect(normaliseCardId("abc")).toBeNull();
});
