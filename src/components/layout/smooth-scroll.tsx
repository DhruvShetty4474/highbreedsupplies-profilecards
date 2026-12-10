"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Site-wide smooth wheel scrolling (Lenis, ~4 KB). Touch scrolling stays native.
 * Off when the device asks for reduced motion; nested scroll areas and dialogs
 * keep their own normal scrolling.
 */
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 1,
      anchors: true,
      allowNestedScroll: true,
      autoRaf: true,
      prevent: (node) => Boolean(node.closest("dialog, [data-lenis-prevent], [role=dialog]")),
    });
    lenis.current = l;
    return () => {
      l.destroy();
      lenis.current = null;
    };
  }, []);

  // New page: start at the top without easing.
  useEffect(() => {
    lenis.current?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
