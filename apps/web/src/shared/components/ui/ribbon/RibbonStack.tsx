import type { ReactNode } from "react";

/** Small ribbon commands set one above the other. */
export function RibbonStack({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-stretch justify-center gap-0.5">{children}</div>;
}
