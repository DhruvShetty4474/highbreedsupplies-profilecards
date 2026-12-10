"use client";

import { useEffect } from "react";

/** /dashboard/help#terms opens the matching <details> section; opening one closes the others. */
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ block: "start" });
      }
    };
    // One policy open at a time (also for browsers without <details name> support).
    const onToggle = (e: Event) => {
      const d = e.target;
      if (!(d instanceof HTMLDetailsElement) || !d.open || !d.name) return;
      document.querySelectorAll<HTMLDetailsElement>(`details[name="${d.name}"]`).forEach((o) => {
        if (o !== d) o.open = false;
      });
    };
    open();
    window.addEventListener("hashchange", open);
    document.addEventListener("toggle", onToggle, true);
    return () => {
      window.removeEventListener("hashchange", open);
      document.removeEventListener("toggle", onToggle, true);
    };
  }, []);
  return null;
}
