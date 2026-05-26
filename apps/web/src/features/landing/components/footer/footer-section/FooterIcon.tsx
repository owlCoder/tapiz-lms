import type { FooterIconProps } from "./types";

export function FooterIcon({ d, viewBox = "0 0 24 24" }: FooterIconProps) {
  return (
    <svg width="13" height="13" viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-50">
      {typeof d === "string" ? <path d={d} /> : d}
    </svg>
  );
}
