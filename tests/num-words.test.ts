import { expect, it } from "vitest";
import { amountInWords, numberToWordsIndian } from "@/lib/num-words";
it("w", () => {
  expect(amountInWords(99900)).toBe("Nine Hundred Ninety-nine only");
  expect(numberToWordsIndian(125000)).toBe("One Lakh Twenty-five Thousand");
  expect(numberToWordsIndian(10000000)).toBe("One Crore");
  expect(amountInWords(15238)).toBe("One Hundred Fifty-two Rupees and Thirty-eight Paise only");
});
