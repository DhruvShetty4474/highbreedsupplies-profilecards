"use client";

import { animate, createScope, createTimeline, stagger, utils } from "animejs";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * All Product page motion (anime.js), in one scope so it is undone on unmount
 * and skipped when the visitor prefers reduced motion.
 *
 * - [data-split]   headline: words rise in on load
 * - [data-reveal]  group: its [data-reveal-item] children rise in when scrolled into view
 * - [data-demo]    the tap demo: loops card tap → page opens → contact saved
 */
export function ProductMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observers: { disconnect(): void }[] = [];
    const cleanups: (() => void)[] = [];

    const scope = createScope({ root, mediaQueries: { reduce: "(prefers-reduced-motion: reduce)" } }).add((self) => {
      if (self?.matches.reduce) return;

      // Headline: wrap words once, then rise them in.
      el.querySelectorAll<HTMLElement>("[data-split]").forEach((h) => {
        if (!h.dataset.splitDone) {
          const words = h.textContent!.trim().split(/\s+/);
          h.replaceChildren(
            ...words.flatMap((w, i) => {
              const outer = document.createElement("span");
              outer.className = "inline-block overflow-hidden pb-[0.08em] align-bottom";
              const inner = document.createElement("span");
              inner.className = "inline-block";
              inner.dataset.word = "";
              inner.textContent = w; // text only, never parsed as HTML
              outer.append(inner);
              return i < words.length - 1 ? [outer, document.createTextNode(" ")] : [outer];
            })
          );
          h.dataset.splitDone = "1";
        }
        animate(h.querySelectorAll("[data-word]"), {
          translateY: ["105%", "0%"],
          opacity: [0, 1],
          duration: 1200,
          delay: stagger(55, { start: 100 }),
          ease: "outQuint",
        });
      });
      animate(el.querySelectorAll("[data-hero-fade]"), {
        opacity: [0, 1],
        translateY: [16, 0],
        duration: 900,
        delay: stagger(90, { start: 650 }),
        ease: "outQuart",
      });

      // Statement: each word goes from faint to full as the paragraph scrolls through the screen.
      el.querySelectorAll<HTMLElement>("[data-words]").forEach((para) => {
        if (!para.dataset.wordsDone) {
          const words = para.textContent!.trim().split(/\s+/);
          para.replaceChildren(
            ...words.flatMap((w, i) => {
              const s = document.createElement("span");
              s.textContent = w;
              s.style.transition = "opacity .25s linear";
              return i < words.length - 1 ? [s, document.createTextNode(" ")] : [s];
            })
          );
          para.dataset.wordsDone = "1";
        }
        const spans = [...para.querySelectorAll("span")];
        let ticking = false;
        const update = () => {
          ticking = false;
          const r = para.getBoundingClientRect();
          const vh = window.innerHeight;
          // 0 when the top reaches 85% of the screen, 1 when the bottom reaches 45%.
          const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
          const lit = p * spans.length;
          spans.forEach((s, i) => (s.style.opacity = String(Math.min(1, Math.max(0.14, lit - i + 0.14)))));
        };
        const onScroll = () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        cleanups.push(() => window.removeEventListener("scroll", onScroll));
      });

      // Curtain sections: scale up from a rounded panel as they enter the screen.
      const curtains = [...el.querySelectorAll<HTMLElement>("[data-curtain]")];
      if (curtains.length) {
        let queued = false;
        const run = () => {
          queued = false;
          const vh = window.innerHeight;
          curtains.forEach((c) => {
            const top = c.getBoundingClientRect().top;
            // 0 when its top is at the bottom of the screen, 1 when it reaches 15% from the top.
            const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.85)));
            c.style.setProperty("--c", (1 - Math.pow(1 - p, 3)).toFixed(4));
          });
        };
        const onScroll = () => {
          if (!queued) {
            queued = true;
            requestAnimationFrame(run);
          }
        };
        run();
        window.addEventListener("scroll", onScroll, { passive: true });
        cleanups.push(() => window.removeEventListener("scroll", onScroll));
      }

      // Buttons lean toward the mouse, then spring back.
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        el.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((b) => {
          const move = (e: PointerEvent) => {
            const r = b.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width - 0.5) * 10;
            const y = ((e.clientY - r.top) / r.height - 0.5) * 8;
            animate(b, { translateX: x, translateY: y, duration: 400, ease: "outQuart" });
          };
          const leave = () => animate(b, { translateX: 0, translateY: 0, duration: 900, ease: "outElastic(1, .45)" });
          b.addEventListener("pointermove", move);
          b.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            b.removeEventListener("pointermove", move);
            b.removeEventListener("pointerleave", leave);
          });
        });
      }

      // Scroll reveals: hide only what is below the fold, then play once on entry.
      el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-reveal-item]");
        const targets = items.length ? items : [group];
        if (group.getBoundingClientRect().top < window.innerHeight * 0.9) return;
        utils.set(targets, { opacity: 0, translateY: 20 });
        const io = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            animate(targets, { opacity: 1, translateY: 0, duration: 1000, delay: stagger(60), ease: "outQuart" });
          },
          { rootMargin: "0px 0px -8% 0px" }
        );
        io.observe(group);
        observers.push(io);
      });

      // Tap demo loop
      const demo = el.querySelector<HTMLElement>("[data-demo]");
      if (demo) {
        const q = (s: string) => demo.querySelector<HTMLElement>(s)!;
        utils.set(q("[data-demo-sheet]"), { translateY: "100%" });
        utils.set(q("[data-demo-toast]"), { opacity: 0, translateY: -12 });
        utils.set(demo.querySelectorAll("[data-demo-ring]"), { scale: 0.4, opacity: 0 });
        const card = q("[data-demo-card]");
        utils.set(card, { translateX: 0, translateY: 0, rotate: -12 });
        // Card waits beside the phone, taps its top, steps back; then the page opens and the contact is saved.
        const tl = createTimeline({ loop: true, loopDelay: 1200, autoplay: false })
          .add(card, { translateX: 190, translateY: -170, rotate: -4, duration: 950, ease: "inOutCubic" }, 400)
          .add(demo.querySelectorAll("[data-demo-ring]"), { scale: [0.4, 1.7], opacity: [0.7, 0], duration: 900, delay: stagger(160), ease: "outQuad" }, "-=120")
          .add(card, { translateX: 0, translateY: 0, rotate: -12, duration: 800, ease: "inOutCubic" }, "-=650")
          .add(q("[data-demo-sheet]"), { translateY: ["100%", "0%"], duration: 800, ease: "outQuart" }, "-=600")
          .add(q("[data-demo-save]"), { scale: [1, 0.94, 1], duration: 380, ease: "inOutQuad" }, "+=500")
          .add(q("[data-demo-toast]"), { opacity: [0, 1], translateY: [-12, 0], duration: 500, ease: "outBack" }, "-=100")
          .add(q("[data-demo-toast]"), { opacity: 0, translateY: -12, duration: 400, ease: "inQuad" }, "+=1300")
          .add(q("[data-demo-sheet]"), { translateY: "100%", duration: 600, ease: "inCubic" }, "-=200");
        // Start from the beginning each time its step opens (How it works), pause when hidden.
        const layer = demo.closest<HTMLElement>("[data-on]");
        if (layer) {
          const sync = () => (layer.dataset.on === "true" ? tl.restart() : tl.pause());
          const mo = new MutationObserver(sync);
          mo.observe(layer, { attributes: true, attributeFilter: ["data-on"] });
          sync();
          observers.push(mo);
        } else {
          const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.3 });
          io.observe(demo);
          observers.push(io);
        }
      }

      // Plan cards lift slightly under a mouse (not on touch, where hover sticks).
      if (window.matchMedia("(hover: hover)").matches) el.querySelectorAll<HTMLElement>("[data-plan]").forEach((card) => {
        card.addEventListener("pointerenter", () => animate(card, { translateY: -6, duration: 600, ease: "outQuart" }));
        card.addEventListener("pointerleave", () => animate(card, { translateY: 0, duration: 700, ease: "outQuart" }));
      });
    });

    return () => {
      observers.forEach((o) => o.disconnect());
      cleanups.forEach((f) => f());
      scope.revert();
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
