import type { ReactNode } from "react";
import { adminLabelClass } from "./adminFormStyles";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className={adminLabelClass}>{label}</label>
      {children}
    </div>
  );
}

