// Page-level heading block — Grid Brutalism
import { ReactNode } from "react";

interface Props {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, action, icon, className = "" }: Props) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-border mb-5 animate-fade-in-up ${className}`}
    >
      <div>
        {subtitle && (
          <div className="kicker text-primary-300! mb-1.5">
            {subtitle}
          </div>
        )}
        <div className="flex items-center gap-2.5">
          {icon && <span className="text-primary-300">{icon}</span>}
          <h2 className="font-(--font-display) text-[22px] tracking-[-0.03em] text-txt-1">
            {title}
          </h2>
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}