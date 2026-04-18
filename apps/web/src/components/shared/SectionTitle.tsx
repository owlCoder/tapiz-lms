// Small section heading used inside cards and panels.
import { ReactNode } from "react";

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold text-gray-800 mb-1">{children}</h3>;
}
