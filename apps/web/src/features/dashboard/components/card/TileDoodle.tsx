import { cloneElement, isValidElement, type ReactNode } from "react";

/* Mini decorative icon bleeding off a tile's bottom-right corner - low-alpha,
   clipped to the tile, behind the content (Android dashboard quick-action parity). */
export function TileDoodle({ icon }: { icon: ReactNode }) {
  if (!isValidElement<{ size?: number }>(icon)) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute -bottom-3 -right-3 -z-10 -rotate-12 text-primary-300/10">
      {cloneElement(icon, { size: 72 })}
    </span>
  );
}
