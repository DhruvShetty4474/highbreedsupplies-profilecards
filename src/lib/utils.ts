import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function appUrl(path = "") {
  const base =
    process.env.APP_URL?.replace(/\/$/, "") ||
    "https://highfis.com";
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function cardNfcUrl(token: string) {
  return `${appUrl()}/c/${token}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function avatarHue(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hues = [160, 175, 145, 200, 30, 280, 210];
  return hues[Math.abs(hash) % hues.length];
}

/** Usernames that would collide with app routes (/[username]). */
export const RESERVED_USERNAMES = new Set([
  "admin", "dashboard", "login", "logout", "signup", "register", "api", "c",
  "auth", "settings", "forgot-password", "reset-password", "verify-email",
  "account", "highbreed", "support", "_next", "go", "manager", "activate",
  "invoice", "pay", "terms", "privacy", "refund", "contact",
]);

/** Public support address (emails, policy pages, help screens). */
export const SUPPORT_EMAIL = "hifissupport@gmail.com";

/** Public contact details (Contact & Grievance Officer). */
export const SUPPORT_PHONE = "+91 77180 90545";
export const SITE_NAME = "www.highfis.com";
