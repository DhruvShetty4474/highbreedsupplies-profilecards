"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const KEY = "hb-dark-preview";

/** TEMPORARY: lets the owner see the dashboards in a dark look. Remove with the .hb-dark block in globals.css. */
export function DarkPreviewToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY) === "1";
    setOn(saved);
    document.documentElement.classList.toggle("hb-dark", saved);
    return () => document.documentElement.classList.remove("hb-dark");
  }, []);

  function flip() {
    const next = !on;
    setOn(next);
    localStorage.setItem(KEY, next ? "1" : "0");
    document.documentElement.classList.toggle("hb-dark", next);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={flip}
      className="hb-focus flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
    >
      <span className="inline-flex items-center gap-2">
        {on ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        Dark theme (preview)
      </span>
      <span className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${on ? "bg-hb-mint" : "bg-white/20"}`}>
        <span className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${on ? "translate-x-3.5" : "translate-x-0.5"}`} />
      </span>
    </button>
  );
}
