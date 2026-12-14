"use client";

import { useEffect, useRef, useState } from "react";

/** ISO card ratio (85.6 × 53.98 mm). */
const W = 3.4;
const H = W / 1.586;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Deep green face with a fine brushed grain, clipped to the card's rounded corners. */
function baseFace(ctx: CanvasRenderingContext2D, w: number, h: number) {
  roundRect(ctx, 0, 0, w, h, w * 0.045);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#04241C");
  g.addColorStop(0.55, "#0A4A38");
  g.addColorStop(1, "#06261D");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Brushed grain: many faint horizontal strokes.
  for (let i = 0; i < 900; i++) {
    const y = Math.random() * h;
    ctx.strokeStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
    ctx.lineWidth = Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }
}

function goldGradient(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "#F3D67A");
  g.addColorStop(0.45, "#C99A1E");
  g.addColorStop(0.7, "#F0C94A");
  g.addColorStop(1, "#A67C00");
  return g;
}

function frontTexture(): HTMLCanvasElement {
  const w = 1024;
  const h = Math.round(w / 1.586);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  baseFace(ctx, w, h);

  // Wordmark
  ctx.fillStyle = goldGradient(ctx, 70, 70, 360, 40);
  ctx.font = "600 44px 'Fraunces Variable', Georgia, serif";
  ctx.letterSpacing = "10px";
  ctx.fillText("HIGHBREED", 72, 118);
  ctx.letterSpacing = "0px";

  // Contactless mark, top right
  ctx.strokeStyle = "rgba(240,201,74,0.85)";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(w - 150, 96, 18 + i * 17, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
  }

  // Chip
  const cx = 72, cy = 230, cw = 150, ch = 116;
  roundRect(ctx, cx, cy, cw, ch, 18);
  ctx.fillStyle = goldGradient(ctx, cx, cy, cw, ch);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,62,0,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + ch / 3); ctx.lineTo(cx + cw * 0.36, cy + ch / 3);
  ctx.moveTo(cx, cy + (2 * ch) / 3); ctx.lineTo(cx + cw * 0.36, cy + (2 * ch) / 3);
  ctx.moveTo(cx + cw, cy + ch / 3); ctx.lineTo(cx + cw * 0.64, cy + ch / 3);
  ctx.moveTo(cx + cw, cy + (2 * ch) / 3); ctx.lineTo(cx + cw * 0.64, cy + (2 * ch) / 3);
  ctx.stroke();
  roundRect(ctx, cx + cw * 0.36, cy + ch * 0.22, cw * 0.28, ch * 0.56, 10);
  ctx.stroke();

  // Name block
  ctx.fillStyle = "rgba(255,248,231,0.92)";
  ctx.font = "600 40px 'Manrope Variable', system-ui, sans-serif";
  ctx.fillText("Your Name", 72, h - 120);
  ctx.fillStyle = "rgba(255,248,231,0.55)";
  ctx.font = "500 26px 'Manrope Variable', system-ui, sans-serif";
  ctx.fillText("Founder · highfis.com/you", 72, h - 76);

  ctx.fillStyle = goldGradient(ctx, w - 230, h - 110, 160, 40);
  ctx.font = "italic 500 34px 'Fraunces Variable', Georgia, serif";
  ctx.fillText("HighCard", w - 230, h - 76);
  return c;
}

function backTexture(): HTMLCanvasElement {
  const w = 1024;
  const h = Math.round(w / 1.586);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  baseFace(ctx, w, h);

  // QR-style block (decorative: seeded, with three finder squares)
  const size = 330, x0 = w - size - 90, y0 = (h - size) / 2, n = 25, m = size / n;
  roundRect(ctx, x0 - 24, y0 - 24, size + 48, size + 48, 28);
  ctx.fillStyle = "#FFF8E7";
  ctx.fill();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "#06261D";
  const finder = (fx: number, fy: number) => {
    ctx.fillRect(x0 + fx * m, y0 + fy * m, 7 * m, 7 * m);
    ctx.fillStyle = "#FFF8E7";
    ctx.fillRect(x0 + (fx + 1) * m, y0 + (fy + 1) * m, 5 * m, 5 * m);
    ctx.fillStyle = "#06261D";
    ctx.fillRect(x0 + (fx + 2) * m, y0 + (fy + 2) * m, 3 * m, 3 * m);
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const inFinder = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
      if (!inFinder && rnd() > 0.52) {
        ctx.beginPath();
        ctx.arc(x0 + i * m + m / 2, y0 + j * m + m / 2, m * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  finder(0, 0);
  finder(n - 7, 0);
  finder(0, n - 7);

  ctx.fillStyle = goldGradient(ctx, 72, 140, 400, 60);
  ctx.font = "500 58px 'Fraunces Variable', Georgia, serif";
  ctx.fillText("Tap or scan", 72, 210);
  ctx.fillStyle = "rgba(255,248,231,0.6)";
  ctx.font = "500 28px 'Manrope Variable', system-ui, sans-serif";
  ctx.fillText("Opens your page.", 72, 266);
  ctx.fillText("Saves your contact.", 72, 306);
  ctx.fillStyle = "rgba(255,248,231,0.35)";
  ctx.font = "600 22px 'Manrope Variable', system-ui, sans-serif";
  ctx.letterSpacing = "6px";
  ctx.fillText("NFC · QR", 72, h - 80);
  return c;
}

/**
 * Three.js HighCard. With `trackId`, the card is driven by that (pinned)
 * section's scroll progress: it glides to the centre, turns over to the QR
 * side mid-way, and writes the progress to the section as `--p` so text can
 * move in step. Follows the pointer, pauses off screen, no idle motion with
 * reduced motion.
 */
export function CardModel({ className = "", trackId }: { className?: string; trackId?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      await document.fonts?.ready;
      if (disposed) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      // Phones: 1.5x is visually identical on a small card and far cheaper to draw.
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.92;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      // Soft studio light: enough for gloss, not enough to wash the green face out.
      scene.environmentIntensity = 0.38;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 0, 8.2);

      const key = new THREE.DirectionalLight(0xfff1d0, 1.1);
      key.position.set(3, 4, 5);
      scene.add(key);

      // Card body: rounded slab with a gold edge
      const shape = new THREE.Shape();
      const r = 0.16, x = -W / 2, y = -H / 2;
      shape.moveTo(x + r, y);
      shape.lineTo(x + W - r, y);
      shape.quadraticCurveTo(x + W, y, x + W, y + r);
      shape.lineTo(x + W, y + H - r);
      shape.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
      shape.lineTo(x + r, y + H);
      shape.quadraticCurveTo(x, y + H, x, y + H - r);
      shape.lineTo(x, y + r);
      shape.quadraticCurveTo(x, y, x + r, y);
      const depth = 0.045;
      const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
      bodyGeo.translate(0, 0, -depth / 2);
      const edgeMat = new THREE.MeshStandardMaterial({ color: 0xb8891a, metalness: 0.85, roughness: 0.32 });
      const card = new THREE.Group();
      card.add(new THREE.Mesh(bodyGeo, edgeMat));

      const faceGeo = new THREE.PlaneGeometry(W, H);
      const textures: InstanceType<typeof THREE.CanvasTexture>[] = [];
      const faceMat = (canvas: HTMLCanvasElement) => {
        const t = new THREE.CanvasTexture(canvas);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        textures.push(t);
        return new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.5, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.28 });
      };
      const front = new THREE.Mesh(faceGeo, faceMat(frontTexture()));
      front.position.z = depth / 2 + 0.0095;
      const back = new THREE.Mesh(faceGeo, faceMat(backTexture()));
      back.position.z = -(depth / 2 + 0.0095);
      back.rotation.y = Math.PI;
      card.add(front, back);
      scene.add(card);

      // Soft contact shadow under the card
      const sc = document.createElement("canvas");
      sc.width = sc.height = 128;
      const sctx = sc.getContext("2d")!;
      const sg = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      sg.addColorStop(0, "rgba(6,38,29,0.45)");
      sg.addColorStop(1, "rgba(6,38,29,0)");
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 128, 128);
      const shadowTex = new THREE.CanvasTexture(sc);
      textures.push(shadowTex);
      const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.25, 0.9), shadowMat);
      // Tilted toward the camera so it reads as a soft ellipse, not a hard line.
      shadow.rotation.x = -Math.PI / 2.8;
      shadow.position.y = -H / 2 - 0.75;
      scene.add(shadow);

      let halfH = 2.2, halfW = 3.9;
      const resize = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        // Keep the whole card in frame on narrow screens.
        // Narrow screens: back off just enough for the card to fill ~85% of the width.
        const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
        const fitWidth = (W / 2) / 0.85 / (tanHalf * camera.aspect);
        if (camera.aspect < 1) {
          camera.position.z = Math.max(8.2, fitWidth);
        } else {
          // Wide: card ≤ 40% of the width and its height ≤ 46% of the screen, whatever the window size.
          const byW = (W / 2) / 0.4 / (tanHalf * camera.aspect);
          const byH = (H / 2) / 0.46 / tanHalf;
          camera.position.z = Math.max(byW, byH);
        }
        halfH = camera.position.z * tanHalf;
        halfW = halfH * camera.aspect;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      // Pointer + scroll targets, eased every frame
      const target = { x: 0, y: 0 }, cur = { x: -0.18, y: 0.5, flip: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientY / window.innerHeight - 0.5) * 0.5;
        target.y = (e.clientX / window.innerWidth - 0.5) * 0.8;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      let visible = true, raf = 0; // eslint-disable-line prefer-const
      const t0 = performance.now();
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !reduce) loop();
      });
      io.observe(el);

      // Frame-rate independent easing: same feel at 60 Hz, 120 Hz or after a dropped frame.
      let last = performance.now();
      const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
      const track = trackId ? document.getElementById(trackId) : null;
      const wide = window.matchMedia("(min-width: 1024px)");
      let progress = 0;
      const onScroll = () => {
        if (track) {
          const r = track.getBoundingClientRect();
          const span = r.height - window.innerHeight;
          progress = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
        } else {
          progress = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
        }
        track?.style.setProperty("--p", progress.toFixed(4));
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      const smooth = (a: number, b: number, x: number) => {
        const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return k * k * (3 - 2 * k);
      };
      const pos = { x: 0, s: 1 };

      const draw = () => {
        const nowMs = performance.now();
        const dt = Math.min(0.05, (nowMs - last) / 1000); // clamp: no jump after a background tab
        last = nowMs;
        const t = (nowMs - t0) / 1000;
        // Scroll story: glide to centre (0–35%), turn over (35–70%), settle.
        const p = progress;
        const flipTarget = smooth(track ? 0.35 : 0, track ? 0.7 : 1, p) * Math.PI;
        const toCentre = smooth(0, 0.35, p);
        // Wide: start centred in the right half of the screen, away from the headline.
        const startX = wide.matches ? halfW * 0.5 : 0;
        pos.x = damp(pos.x, startX * (1 - toCentre), 6, dt);
        pos.s = damp(pos.s, wide.matches ? 1 + toCentre * 0.22 : 1 + toCentre * 0.08, 6, dt);
        card.position.x = pos.x;
        card.scale.setScalar(pos.s);
        shadow.position.x = pos.x;
        // Touch screens: no hover, so the card sways on its own.
        const tx = coarse ? Math.sin(t * 0.6) * 0.08 : target.x;
        const ty = coarse ? Math.sin(t * 0.45) * 0.18 : target.y;
        cur.x = damp(cur.x, tx - 0.12, 4, dt);
        cur.y = damp(cur.y, ty + (reduce ? 0.45 : Math.sin(t * 0.5) * 0.2 + 0.35), 4, dt);
        cur.flip = damp(cur.flip, flipTarget, 8, dt);
        card.rotation.set(cur.x, cur.y + cur.flip, reduce ? 0.04 : Math.sin(t * 0.7) * 0.03);
        // Phones: card in the upper half, text below it.
        const baseY = wide.matches ? 0 : halfH * 0.38;
        card.position.y = baseY + (reduce ? 0 : Math.sin(t * 1.1) * 0.08);
        shadow.position.y = baseY - H / 2 - 0.75;
        const lift = 1 - Math.abs(card.position.y - baseY) * 1.5;
        shadow.scale.set(0.9 + lift * 0.1, 1, 1);
        shadowMat.opacity = 0.55 + lift * 0.25;
        renderer.render(scene, camera);
      };
      const loop = () => {
        cancelAnimationFrame(raf);
        last = performance.now();
        const tick = () => {
          if (!visible || document.hidden) return;
          draw();
          raf = requestAnimationFrame(tick);
        };
        tick();
      };
      const onVis = () => !document.hidden && visible && !reduce && loop();
      document.addEventListener("visibilitychange", onVis);
      if (reduce) draw();
      else loop();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        document.removeEventListener("visibilitychange", onVis);
        bodyGeo.dispose();
        faceGeo.dispose();
        shadow.geometry.dispose();
        edgeMat.dispose();
        shadowMat.dispose();
        (front.material as InstanceType<typeof THREE.Material>).dispose();
        (back.material as InstanceType<typeof THREE.Material>).dispose();
        textures.forEach((x) => x.dispose());
        envTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [trackId]);

  return (
    <div
      ref={host}
      aria-hidden
      className={`transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"} ${className || "relative"}`}
    />
  );
}
