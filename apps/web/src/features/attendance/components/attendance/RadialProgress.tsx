// SVG radial progress ring showing an attendance percentage.
import { useState, useEffect } from "react";

interface Props {
  pct: number;
  size?: number;
}

export function RadialProgress({ pct, size = 120 }: Props) {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setProgress(pct), 200);
    return () => clearTimeout(t);
  }, [pct]);
  const color = progress >= 70 ? "var(--color-primary-700)" : progress >= 50 ? "var(--color-signal-400)" : "var(--color-warn)";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-border)" strokeWidth="8" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={circ - (circ * progress) / 100}
        style={{ transition: "stroke-dashoffset 1.2s ease, stroke 0.3s" }} />
    </svg>
  );
}
