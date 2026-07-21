import { useEffect, useRef } from "react";

type Star = { x: number; y: number; z: number; r: number; tw: number; hue: number };
type Planet = {
  cx: number; // orbit center (fraction of width)
  cy: number; // orbit center (fraction of height)
  orbit: number; // orbit radius (fraction of min dimension)
  radius: number; // planet radius px
  speed: number; // angular velocity
  angle: number; // current angle
  tilt: number; // orbit ellipse squash
  color: "orange" | "purple" | "ink";
  ring: boolean;
};
type Meteor = { x: number; y: number; vx: number; vy: number; len: number; life: number; ttl: number };
type Rgb = { r: number; g: number; b: number };
type ThemeVars = { orange: Rgb; purple: Rgb; star: Rgb; ink: Rgb; planet: Rgb; light: boolean };

const NETWORK_NODES = [
  { x: 0.1, y: 0.23, accent: "purple" },
  { x: 0.35, y: 0.34, accent: "orange" },
  { x: 0.56, y: 0.18, accent: "purple" },
  { x: 0.74, y: 0.42, accent: "orange" },
  { x: 0.91, y: 0.27, accent: "purple" },
] as const;

const hexToRgb = (hex: string): Rgb => {
  const m = hex.replace("#", "").trim();
  const v = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const n = parseInt(v || "0", 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

/**
 * Interactive, theme-aware cosmos backdrop. A soft parallax starfield with
 * glowing planets on smooth tilted orbits and a faint central sun-glow. The
 * whole field is clipped to the three hero panel rectangles (read live from the
 * DOM) so it renders ONLY inside the cards; the white gaps between cards slice
 * it. Re-reads its palette whenever the light/dark theme toggles.
 */
export function HeroCosmos() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let planets: Planet[] = [];
    let meteors: Meteor[] = [];
    let nextMeteor = 1.5 + Math.random() * 3; // seconds until next shooting star
    let clipRects: { x: number; y: number; w: number; h: number; r: number }[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    const drift = { x: 0, y: 0 };
    let isInView = true;
    let isDocumentVisible = !document.hidden;

    const readTheme = (): ThemeVars => {
      const s = getComputedStyle(canvas);
      const g = (n: string, fb: string) => s.getPropertyValue(n).trim() || fb;
      return {
        orange: hexToRgb(g("--lp-orange", "#17b3a3")),
        purple: hexToRgb(g("--lp-purple", "#3b7fd4")),
        star: hexToRgb(g("--lp-cosmos-star", "#6b6484")),
        ink: hexToRgb(g("--lp-cosmos-ink", "#f4f2f9")),
        planet: hexToRgb(g("--lp-cosmos-star", "#6b6484")),
        light: !document.documentElement.classList.contains("dark"),
      };
    };
    let theme = readTheme();
    const colorOf = (c: Planet["color"]) => (c === "orange" ? theme.orange : c === "purple" ? theme.purple : theme.planet);

    const seed = () => {
      meteors = [];
      // two depth bands in one array: a faint, slow "distant" majority (low z)
      // plus a smaller "near" group (high z) that drifts/twinkles more - reads
      // as actual depth rather than a single flat plane of dots.
      const count = Math.min(150, Math.round((width * height) / 12000));
      stars = Array.from({ length: count }, () => {
        const isNear = Math.random() < 0.22;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z: isNear ? 0.65 + Math.random() * 0.45 : 0.08 + Math.random() * 0.35,
          r: isNear ? 0.6 + Math.random() * 1.6 : 0.25 + Math.random() * 0.8,
          tw: Math.random() * Math.PI * 2,
          hue: Math.random(), // 0 = star color, 1 = tinted (orange/purple accent)
        };
      });
      // planets on smooth tilted orbits around two loose centers - kept low/central
      // in each cluster so orbits stay clear of the side-card header (icon + stat)
      // sitting in the top-left of the two right-most panels.
      planets = [
        { cx: 0.3, cy: 0.6, orbit: 0.2, radius: 8, speed: 0.16, angle: 0.4, tilt: 0.4, color: "orange", ring: true },
        { cx: 0.3, cy: 0.6, orbit: 0.34, radius: 5, speed: -0.1, angle: 2.1, tilt: 0.4, color: "purple", ring: false },
        { cx: 0.3, cy: 0.6, orbit: 0.5, radius: 6, speed: 0.06, angle: 4.0, tilt: 0.4, color: "ink", ring: false },
        { cx: 0.84, cy: 0.62, orbit: 0.16, radius: 10, speed: 0.12, angle: 1.2, tilt: 0.5, color: "purple", ring: true },
        { cx: 0.84, cy: 0.62, orbit: 0.3, radius: 4.5, speed: -0.08, angle: 3.3, tilt: 0.5, color: "orange", ring: false },
      ];
    };

    const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const d = dpr();
      canvas.width = Math.round(width * d);
      canvas.height = Math.round(height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      theme = readTheme();
      seed();
      readClip();
    };

    const readClip = () => {
      const host = canvas.parentElement;
      if (!host) return;
      const base = canvas.getBoundingClientRect();
      const panels = host.querySelectorAll<HTMLElement>(".lp-hero-panel");
      clipRects = Array.from(panels).map((p) => {
        const r = p.getBoundingClientRect();
        const radius = parseFloat(getComputedStyle(p).borderRadius) || 24;
        return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, r: radius };
      });
    };

    const roundRectPath = (x: number, y: number, w: number, h: number, r: number) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
    };

    const mix = (a: Rgb, b: Rgb, t: number): Rgb => ({
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t),
    });

    // spawn a shooting star from the top edge, streaking down-right
    const spawnMeteor = () => {
      const speed = 380 + Math.random() * 260;
      const angle = Math.PI * (0.16 + Math.random() * 0.12); // ~29–50° below horizontal
      meteors.push({
        x: Math.random() * width * 0.9,
        y: -20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 90 + Math.random() * 70,
        life: 0,
        ttl: 0.9 + Math.random() * 0.5,
      });
    };

    let raf = 0;
    let last = performance.now();
    let frame = 0;
    const render = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      // re-read palette periodically as a safety net (theme/skin swaps, late CSS)
      if (frame++ % 30 === 0) theme = readTheme();
      ctx.clearRect(0, 0, width, height);

      if (clipRects.length) {
        ctx.save();
        ctx.beginPath();
        for (const rc of clipRects) roundRectPath(rc.x, rc.y, rc.w, rc.h, rc.r);
        ctx.clip();
      }

      // ---- base fill (deep space / pale space, per theme) ----
      ctx.fillStyle = `rgb(${theme.ink.r},${theme.ink.g},${theme.ink.b})`;
      ctx.fillRect(0, 0, width, height);

      // ---- soft nebula washes + a faint central sun-glow ----
      const wash = (fx: number, fy: number, c: Rgb, a: number, rad: number) => {
        const g = ctx.createRadialGradient(fx * width, fy * height, 0, fx * width, fy * height, rad);
        g.addColorStop(0, `rgba(${c.r},${c.g},${c.b},${a})`);
        g.addColorStop(1, `rgba(${c.r},${c.g},${c.b},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      };
      // one clean corner glow per accent - barely-there on both themes
      const na = theme.light ? 0.012 : 0.025;
      const maxDim = Math.max(width, height);
      wash(0.03, -0.08, theme.orange, na, maxDim * 0.85);
      wash(1.0, 1.08, theme.purple, na, maxDim * 0.9);

      // a third, slowly drifting aurora wash - gives the corner glows a gentle
      // "breathing" quality instead of feeling like a static painted backdrop
      if (!reduce) {
        const auroraT = time / 9000;
        const ax = 0.5 + Math.sin(auroraT) * 0.42;
        const ay = 0.5 + Math.cos(auroraT * 0.8) * 0.38;
        const auroraA = (theme.light ? 0.01 : 0.018) * (0.6 + 0.4 * Math.sin(auroraT * 1.3));
        wash(ax, ay, theme.purple, auroraA, maxDim * 0.6);
      }

      // easing parallax pull (subtle)
      const tX = pointer.active ? (pointer.x - width / 2) * 0.005 : 0;
      const tY = pointer.active ? (pointer.y - height / 2) * 0.005 : 0;
      drift.x += (tX - drift.x) * 0.04;
      drift.y += (tY - drift.y) * 0.04;

      const minDim = Math.min(width, height);

      // ---- faint depth grid: a slow-drifting field of dots, radially faded so it
      // reads as depth cues rather than a flat technical overlay ----
      {
        const spacing = 46;
        const gx = drift.x * 2;
        const gy = drift.y * 2 + (reduce ? 0 : (time / 260) % spacing);
        const cx = width / 2;
        const cy = height / 2;
        const maxR = Math.hypot(cx, cy);
        const baseA = theme.light ? 0.05 : 0.07;
        for (let y = -spacing; y < height + spacing; y += spacing) {
          for (let x = -spacing; x < width + spacing; x += spacing) {
            const px = x + gx;
            const py = y + gy;
            const d = Math.hypot(px - cx, py - cy) / maxR;
            const a = baseA * (1 - Math.min(1, d));
            if (a <= 0.003) continue;
            ctx.beginPath();
            ctx.arc(px, py, 1, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${theme.star.r},${theme.star.g},${theme.star.b},${a})`;
            ctx.fill();
          }
        }
      }

      // ---- stars: soft glow dots, a few accent-tinted ----
      for (const star of stars) {
        const px = star.x + drift.x * star.z * 4;
        const py = star.y + drift.y * star.z * 4 + (reduce ? 0 : Math.sin(time / 7000 + star.tw) * 1.2 * star.z);
        const twinkle = reduce ? 0.7 : 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(time / 1300 + star.tw));
        const size = star.r * (0.5 + star.z * 0.9);
        const tint = star.hue > 0.86 ? (star.hue > 0.93 ? theme.purple : theme.orange) : theme.star;
        const c = mix(theme.star, tint, star.hue > 0.86 ? 0.7 : 0);
        const alpha = (0.11 + 0.28 * star.z) * twinkle;

        // halo for the brighter stars
        if (star.z > 0.7) {
          const halo = ctx.createRadialGradient(px, py, 0, px, py, size * 4);
          halo.addColorStop(0, `rgba(${c.r},${c.g},${c.b},${alpha * 0.5})`);
          halo.addColorStop(1, `rgba(${c.r},${c.g},${c.b},0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(px, py, size * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${c.r},${c.g},${c.b},${alpha})`;
        ctx.fill();

        if (pointer.active) {
          const d = Math.hypot(px - pointer.x, py - pointer.y);
          if (d < 140) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(${theme.purple.r},${theme.purple.g},${theme.purple.b},${(1 - d / 140) * 0.35})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      // ---- service constellation: a deliberately small, calm network that
      // suggests connected Tapiz products without competing with the copy ----
      const nodePositions = NETWORK_NODES.map((node) => ({
        x: node.x * width + drift.x * 2,
        y: node.y * height + drift.y * 2,
        color: node.accent === "orange" ? theme.orange : theme.purple,
      }));
      ctx.lineWidth = 0.75;
      for (let i = 0; i < nodePositions.length - 1; i++) {
        const from = nodePositions[i];
        const to = nodePositions[i + 1];
        const pulse = reduce ? 0.12 : 0.09 + Math.sin(time / 1500 + i) * 0.04;
        const line = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
        line.addColorStop(0, `rgba(${from.color.r},${from.color.g},${from.color.b},${pulse})`);
        line.addColorStop(1, `rgba(${to.color.r},${to.color.g},${to.color.b},${pulse})`);
        ctx.strokeStyle = line;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
      for (const node of nodePositions) {
        const nodePulse = reduce ? 1 : 0.82 + Math.sin(time / 1100 + node.x) * 0.18;
        const halo = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 13);
        halo.addColorStop(0, `rgba(${node.color.r},${node.color.g},${node.color.b},${0.22 * nodePulse})`);
        halo.addColorStop(1, `rgba(${node.color.r},${node.color.g},${node.color.b},0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${node.color.r},${node.color.g},${node.color.b},${0.7 * nodePulse})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- meteors / shooting stars: occasional streaks with a fading tail ----
      if (!reduce) {
        nextMeteor -= dt;
        if (nextMeteor <= 0) {
          spawnMeteor();
          nextMeteor = 2.5 + Math.random() * 4;
        }
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.life > m.ttl || m.x > width + 60 || m.y > height + 60) {
          meteors.splice(i, 1);
          continue;
        }
        const fade = Math.sin((m.life / m.ttl) * Math.PI); // ease in/out
        const nrm = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / nrm) * m.len;
        const ty = m.y - (m.vy / nrm) * m.len;
        const o = theme.orange;
        const trail = ctx.createLinearGradient(m.x, m.y, tx, ty);
        trail.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
        trail.addColorStop(0.3, `rgba(${o.r},${o.g},${o.b},${0.6 * fade})`);
        trail.addColorStop(1, `rgba(${o.r},${o.g},${o.b},0)`);
        ctx.strokeStyle = trail;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.lineCap = "butt";
        // bright head
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${fade})`;
        ctx.fill();
      }

      // ---- planets: smooth orbit ring + lit body with shadow + glow ----
      for (const p of planets) {
        if (!reduce) p.angle += p.speed * dt;
        const cx = p.cx * width + drift.x * 5;
        const cy = p.cy * height + drift.y * 5;
        const ox = p.orbit * minDim;
        const oy = p.orbit * minDim * p.tilt;
        const col = colorOf(p.color);

        // orbit ring - smooth, faint
        ctx.beginPath();
        ctx.ellipse(cx, cy, ox, oy, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${col.r},${col.g},${col.b},${theme.light ? 0.09 : 0.11})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        const px = cx + Math.cos(p.angle) * ox;
        const py = cy + Math.sin(p.angle) * oy;

        // glow - slightly tighter/softer on dark theme
        const glowR = p.radius * (theme.light ? 2.6 : 2.2);
        const glowA = theme.light ? 0.28 : 0.2;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, glowR);
        glow.addColorStop(0, `rgba(${col.r},${col.g},${col.b},${glowA})`);
        glow.addColorStop(1, `rgba(${col.r},${col.g},${col.b},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, glowR, 0, Math.PI * 2);
        ctx.fill();

        // body with a lit side (radial gradient offset toward a virtual sun)
        const lit = ctx.createRadialGradient(
          px - p.radius * 0.4,
          py - p.radius * 0.4,
          p.radius * 0.1,
          px,
          py,
          p.radius,
        );
        lit.addColorStop(0, `rgb(${Math.min(255, col.r + 60)},${Math.min(255, col.g + 60)},${Math.min(255, col.b + 60)})`);
        lit.addColorStop(1, `rgb(${col.r},${col.g},${col.b})`);
        ctx.fillStyle = lit;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();

        // Saturn-style ring
        if (p.ring) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(-0.5);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.radius * 2, p.radius * 0.72, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${col.r},${col.g},${col.b},0.55)`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      // custom cursor: a comet - soft glow halo, a spinning dashed ring, and a
      // bright accent core, only while the pointer is over the hero
      if (pointer.active) {
        const { orange: o, purple: pu } = theme;
        // soft glow halo
        const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 30);
        halo.addColorStop(0, `rgba(${o.r},${o.g},${o.b},0.28)`);
        halo.addColorStop(0.6, `rgba(${pu.r},${pu.g},${pu.b},0.1)`);
        halo.addColorStop(1, `rgba(${pu.r},${pu.g},${pu.b},0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 30, 0, Math.PI * 2);
        ctx.fill();

        // spinning dashed orbit ring
        if (!reduce) {
          ctx.save();
          ctx.translate(pointer.x, pointer.y);
          ctx.rotate((time / 1400) % (Math.PI * 2));
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${pu.r},${pu.g},${pu.b},0.8)`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // bright accent core with a tiny white highlight
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${o.r},${o.g},${o.b})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pointer.x - 1, pointer.y - 1, 1.1, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fill();
      }

      if (clipRects.length) ctx.restore();
      raf = !reduce && isInView && isDocumentVisible ? requestAnimationFrame(render) : 0;
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    // re-read palette whenever the theme (html class/attr) changes
    const themeObserver = new MutationObserver(() => {
      theme = readTheme();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-skin"] });

    const startIfNeeded = () => {
      if (!reduce && isInView && isDocumentVisible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(render);
      }
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isInView = entry?.isIntersecting ?? false;
      startIfNeeded();
    }, { threshold: 0.01 });
    visibilityObserver.observe(canvas);
    const onVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      startIfNeeded();
    };

    resize();
    raf = requestAnimationFrame(render);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("scroll", readClip, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", readClip);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="lp-hero-cosmos" aria-hidden="true" />;
}
