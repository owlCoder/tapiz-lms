// Page-level heading block with title, subtitle, icon, and optional action slot.
import { ReactNode } from "react";

interface Props {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function PageHeader({ title, subtitle, action, icon }: Props) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div>
        <div className="flex gap-x-2">
          {icon}
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        </div>
        {subtitle && <p className="text-sm text-primary-700">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
