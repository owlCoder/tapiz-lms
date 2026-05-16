import { useId } from "react";

export function Sparkline({ data, color = "var(--color-primary-300)" }: { data: number[]; color?: string }) {
  const id = useId();
  if (!data || data.length < 2) return null;
  const W = 96, H = 32;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [i * W / (data.length - 1), H - ((v - min) / range) * (H - 4) - 2] as [number, number]);
  const path = pts.reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p[0]} ${p[1]}`;
    const p0 = arr[i - 1];
    const c1x = p0[0] + (p[0] - (arr[i - 2]?.[0] ?? p0[0])) / 6;
    const c1y = p0[1] + (p[1] - (arr[i - 2]?.[1] ?? p0[1])) / 6;
    const c2x = p[0] - ((arr[i + 1]?.[0] ?? p[0]) - p0[0]) / 6;
    const c2y = p[1] - ((arr[i + 1]?.[1] ?? p[1]) - p0[1]) / 6;
    return `${acc} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p[0]} ${p[1]}`;
  }, "");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block overflow-visible shrink-0">
      <defs>
        <linearGradient id={`sp-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L ${W} ${H} L 0 ${H} Z`} fill={`url(#sp-${id})`} stroke="none" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.2" fill={color} />
    </svg>
  );
}
