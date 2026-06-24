import { LockIcon } from "@tapizlabs/ui";
import type { ReactNode } from "react";

interface MobileNavIconProps {
  icon: ReactNode;
  locked: boolean;
  sizeClassName: string;
  active?: boolean;
}

export function MobileNavIcon({ icon, locked, sizeClassName, active = false }: MobileNavIconProps) {
  const iconTone = active ? "text-primary-300" : "text-txt-3";

  return (
    <span className={`flex items-center justify-center ${sizeClassName} ${iconTone}`}>
      {locked ? <LockIcon aria-hidden="true" /> : icon}
    </span>
  );
}
