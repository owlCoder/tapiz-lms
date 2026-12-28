import { Lock } from "@tapizlabs/ui";
import type { ReactNode } from "react";

interface MobileNavIconProps {
  icon: ReactNode;
  locked: boolean;
  sizeClassName: string;
  active?: boolean;
  /** Bottom bar: the active page sits on a accent pill. */
  pill?: boolean;
  /** Bottom bar: the role's main action sits on an ink pill. */
  featured?: boolean;
}

export function MobileNavIcon({ icon, locked, sizeClassName, active = false, pill = false, featured = false }: MobileNavIconProps) {
  const iconTone = active ? "text-txt-1" : "text-txt-3";

  const onPill = pill && active ? "text-(--tapiz-on-accent)" : iconTone;
  const glyph = (
    <span className={`flex items-center justify-center ${sizeClassName} ${featured && !active ? "text-ink-200" : onPill}`}>
      {locked ? <Lock aria-hidden="true" /> : icon}
    </span>
  );
  if (!pill) return glyph;
  const fill = active ? "bg-(--tapiz-accent)" : featured ? "bg-txt-1" : "";
  return <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200 ${fill}`}>{glyph}</span>;
}
