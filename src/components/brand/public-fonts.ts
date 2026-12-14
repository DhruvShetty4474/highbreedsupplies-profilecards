import localFont from "next/font/local";
import "@fontsource/instrument-serif/400-italic.css";

/**
 * Public pages: Clash Display headlines, Satoshi text (both Fontshare, ITF Free Font License,
 * self-hosted in src/app/fonts), Instrument Serif italic accents. See .hb-public in globals.css.
 */
const clash = localFont({
  src: [
    { path: "../../app/fonts/clash-display-500.woff2", weight: "500" },
    { path: "../../app/fonts/clash-display-600.woff2", weight: "600" },
  ],
  variable: "--font-clash",
  display: "swap",
});

const satoshi = localFont({
  src: [
    { path: "../../app/fonts/satoshi-400.woff2", weight: "400" },
    { path: "../../app/fonts/satoshi-500.woff2", weight: "500" },
    { path: "../../app/fonts/satoshi-700.woff2", weight: "700" },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

/** Put on the root of a public page (landing, sign in, register). */
export const publicFontClass = `${clash.variable} ${satoshi.variable} hb-public`;
