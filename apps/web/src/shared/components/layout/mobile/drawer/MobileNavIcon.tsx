import { Lock } from "@tapizlabs/ui";
import type { ReactNode } from "react";

interface MobileNavIconProps {
  icon: ReactNode;
  locked: boolean;
  sizeClassName: string;
  active?: boolean;
  /** Bottom bar: the active page sits on a lime pill. */
  pill?: boolean;
}

export function MobileNavIcon({ icon, locked, sizeClassName, active = false, pill = false }: MobileNavIconProps) {
  const iconTone = active ? "text-txt-1" : "text-txt-3";

  const glyph = (
    <span className={`flex items-center justify-center ${sizeClassName} ${pill && active ? "text-[#101112]" : iconTone}`}>
      {locked ? <Lock aria-hidden="true" /> : icon}
    </span>
  );
  if (!pill) return glyph;
  return <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-(--tapiz-lime)" : ""}`}>{glyph}</span>;
}
