import type { ReactNode } from "react";

/** The shared stage of the release drawings: token colours only, so it follows the theme. */
export function ArtFrame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 640 280" className="whatsnew-art" aria-hidden="true">
      <rect width="640" height="280" fill="var(--color-ink-300)" />
      {children}
    </svg>
  );
}
