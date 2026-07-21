import { useEffect, useRef, useState } from "react";

type Meteor = { x: number; y: number; r: number; speed: number; rot: number; spin: number };
type Coin = { x: number; y: number; r: number; speed: number; pulse: number };
type TrailDot = { x: number; y: number; life: number };
type Ship = { x: number };

const SHIP_Y_FROM_BOTTOM = 34;
const SHIP_R = 9;
const SHIP_SPEED = 320; // px/sec
const SPAWN_START = 0.85; // seconds between meteor spawns at run start
const SPAWN_MIN = 0.28; // fastest meteor spawn rate
const COIN_SPAWN = 3.2; // seconds between star pickups
const COIN_BONUS = 5; // score added per star collected
const BEST_KEY = "tapiz.cometDodge.best";

const readBest = () => {
  if (typeof window === "undefined") return 0;
  const v = Number(window.localStorage.getItem(BEST_KEY));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/**
 * Self-contained game loop for the offline "Comet Dodge" mini-game: a ship at
 * the bottom dodges falling meteors while grabbing purple stars for bonus
 * points; score is seconds survived plus pickups. Runs entirely client-side on
 * a canvas - no network. Best score persists in localStorage; the run pauses
 * when the window loses focus so you don't die while alt-tabbed.
 */
export function useCometDodge(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [isRunning, setIsRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const stateRef = useRef({
    ship: { x: 0.5 } as Ship,
    meteors: [] as Meteor[],
    coins: [] as Coin[],
    trail: [] as TrailDot[],
    keys: { left: false, right: false },
    nextSpawn: SPAWN_START,
    nextCoin: COIN_SPAWN,
    bonus: 0, // points from collected stars
    elapsed: 0,
    flash: 0, // near-miss / pickup flash intensity
    paused: false,
    width: 0,
    height: 0,
  });
  const isRunningRef = useRef(false);
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  const start = () => {
    const s = stateRef.current;
    s.ship.x = 0.5;
    s.meteors = [];
    s.coins = [];
    s.trail = [];
    s.nextSpawn = SPAWN_START;
    s.nextCoin = COIN_SPAWN;
    s.bonus = 0;
    s.elapsed = 0;
    s.flash = 0;
    s.paused = false;
    setScore(0);
    setIsGameOver(false);
    setIsRunning(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const state = stateRef.current;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      state.width = rect.width;
      state.height = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") state.keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d") state.keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") state.keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d") state.keys.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // pause while the tab/window is unfocused, resume on return
    const onBlur = () => { state.paused = true; };
    const onFocus = () => { state.paused = false; };
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      state.ship.x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    };
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerdown", onPointer);

    let raf = 0;
    let last = performance.now();

    const render = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const { width, height } = state;
      ctx.clearRect(0, 0, width, height);

      const shipPx = { x: state.ship.x * width, y: height - SHIP_Y_FROM_BOTTOM };

      if (isRunningRef.current && !state.paused) {
        state.elapsed += dt;
        setScore(Math.floor(state.elapsed) + state.bonus);
        if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.5);

        // ship movement (keyboard) - pointer sets position directly above
        const dir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
        if (dir !== 0 && width > 0) state.ship.x = Math.min(1, Math.max(0, state.ship.x + (dir * SHIP_SPEED * dt) / width));

        // ship trail
        state.trail.push({ x: shipPx.x, y: shipPx.y + SHIP_R, life: 0 });
        if (state.trail.length > 26) state.trail.shift();

        // spawn meteors, ramping difficulty with elapsed time
        state.nextSpawn -= dt;
        if (state.nextSpawn <= 0) {
          state.nextSpawn = Math.max(SPAWN_MIN, SPAWN_START - state.elapsed * 0.02);
          state.meteors.push({
            x: Math.random() * width,
            y: -20,
            r: 6 + Math.random() * 10,
            speed: 90 + Math.random() * 60 + state.elapsed * 2,
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 3,
          });
        }

        // spawn collectible stars
        state.nextCoin -= dt;
        if (state.nextCoin <= 0) {
          state.nextCoin = COIN_SPAWN + Math.random() * 1.5;
          state.coins.push({ x: 20 + Math.random() * (width - 40), y: -16, r: 6, speed: 120 + Math.random() * 40, pulse: 0 });
        }

        // meteors: move + collision
        for (let i = state.meteors.length - 1; i >= 0; i--) {
          const m = state.meteors[i];
          m.y += m.speed * dt;
          m.rot += m.spin * dt;
          if (m.y - m.r > height) {
            state.meteors.splice(i, 1);
            continue;
          }
          const dist = Math.hypot(m.x - shipPx.x, m.y - shipPx.y);
          if (dist < m.r + SHIP_R) {
            isRunningRef.current = false;
            setIsRunning(false);
            setIsGameOver(true);
            const final = Math.floor(state.elapsed) + state.bonus;
            setBest((b) => {
              const nb = Math.max(b, final);
              if (typeof window !== "undefined") window.localStorage.setItem(BEST_KEY, String(nb));
              return nb;
            });
          } else if (dist < m.r + SHIP_R + 8) {
            state.flash = Math.max(state.flash, 0.5); // near-miss juice
          }
        }

        // coins: move + collect
        for (let i = state.coins.length - 1; i >= 0; i--) {
          const c = state.coins[i];
          c.y += c.speed * dt;
          c.pulse += dt * 6;
          if (c.y - c.r > height) {
            state.coins.splice(i, 1);
            continue;
          }
          if (Math.hypot(c.x - shipPx.x, c.y - shipPx.y) < c.r + SHIP_R + 3) {
            state.coins.splice(i, 1);
            state.bonus += COIN_BONUS;
            state.flash = 1;
          }
        }
      }

      // ---- draw trail ----
      for (let i = 0; i < state.trail.length; i++) {
        const tdot = state.trail[i];
        const a = (i / state.trail.length) * 0.4;
        ctx.fillStyle = `rgba(169,137,245,${a})`;
        ctx.beginPath();
        ctx.arc(tdot.x, tdot.y, 2 + (i / state.trail.length) * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- draw coins (crisp purple stars, slow spin + pulse) ----
      for (const c of state.coins) {
        const pr = c.r + Math.sin(c.pulse) * 1.2;
        const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, pr * 2.8);
        glow.addColorStop(0, "rgba(169,137,245,0.55)");
        glow.addColorStop(1, "rgba(169,137,245,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(c.x, c.y, pr * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.pulse * 0.25);
        drawStar(ctx, 0, 0, 5, pr, pr * 0.45, "#b79bff");
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1;
        ctx.stroke();
        // bright center sparkle
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.beginPath();
        ctx.arc(0, 0, pr * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ---- draw meteors as comets (fiery tail + rocky core + rim light) ----
      for (const m of state.meteors) {
        const tailLen = m.r * 3.4;

        // tapered tail streaking up (opposite to fall), fading out
        const tailGrad = ctx.createLinearGradient(m.x, m.y, m.x, m.y - tailLen);
        tailGrad.addColorStop(0, "rgba(255,196,120,0.9)");
        tailGrad.addColorStop(0.4, "rgba(252,109,38,0.55)");
        tailGrad.addColorStop(1, "rgba(252,109,38,0)");
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(m.x - m.r * 0.7, m.y);
        ctx.quadraticCurveTo(m.x, m.y - tailLen * 0.7, m.x, m.y - tailLen);
        ctx.quadraticCurveTo(m.x, m.y - tailLen * 0.7, m.x + m.r * 0.7, m.y);
        ctx.closePath();
        ctx.fill();

        // soft heat halo around the head
        const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 1.9);
        halo.addColorStop(0, "rgba(255,150,70,0.45)");
        halo.addColorStop(1, "rgba(252,109,38,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // rocky core - lit from top-left, darker lower-right for volume
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        const body = ctx.createRadialGradient(-m.r * 0.35, -m.r * 0.35, m.r * 0.1, 0, 0, m.r);
        body.addColorStop(0, "#ffd9a0");
        body.addColorStop(0.45, "#fc6d26");
        body.addColorStop(1, "#b83c12");
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
        // couple of craters for texture
        ctx.fillStyle = "rgba(120,40,12,0.4)";
        ctx.beginPath();
        ctx.arc(m.r * 0.3, m.r * 0.2, m.r * 0.22, 0, Math.PI * 2);
        ctx.arc(-m.r * 0.15, m.r * 0.4, m.r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        // bright rim light
        ctx.strokeStyle = "rgba(255,224,180,0.7)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, m.r - 0.6, Math.PI * 1.05, Math.PI * 1.75);
        ctx.stroke();
        ctx.restore();
      }

      // ---- draw ship ----
      const sx = shipPx.x;
      const sy = shipPx.y;
      ctx.save();
      ctx.translate(sx, sy);
      const gr = 22 + state.flash * 10;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
      glow.addColorStop(0, `rgba(169,137,245,${0.5 + state.flash * 0.4})`);
      glow.addColorStop(1, "rgba(169,137,245,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, gr, 0, Math.PI * 2);
      ctx.fill();
      // thruster flame (flickers)
      const flame = SHIP_R * (0.9 + Math.sin(time / 40) * 0.25);
      const fl = ctx.createLinearGradient(0, SHIP_R * 0.6, 0, SHIP_R * 0.6 + flame);
      fl.addColorStop(0, "rgba(255,196,120,0.95)");
      fl.addColorStop(1, "rgba(252,109,38,0)");
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.moveTo(-SHIP_R * 0.4, SHIP_R * 0.6);
      ctx.lineTo(0, SHIP_R * 0.6 + flame);
      ctx.lineTo(SHIP_R * 0.4, SHIP_R * 0.6);
      ctx.closePath();
      ctx.fill();

      // hull - arrow craft with a lighter cockpit face
      const hull = ctx.createLinearGradient(0, -SHIP_R, 0, SHIP_R);
      hull.addColorStop(0, "#c9b3ff");
      hull.addColorStop(1, "#7f5fe0");
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(0, -SHIP_R * 1.15);
      ctx.lineTo(SHIP_R * 0.95, SHIP_R * 0.85);
      ctx.lineTo(0, SHIP_R * 0.45);
      ctx.lineTo(-SHIP_R * 0.95, SHIP_R * 0.85);
      ctx.closePath();
      ctx.fill();
      // cockpit dot
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(0, -SHIP_R * 0.15, SHIP_R * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [canvasRef]);

  return { score, best, isRunning, isGameOver, start };
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outer: number, inner: number, color: string) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outer);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
    rot += step;
  }
  ctx.lineTo(cx, cy - outer);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
