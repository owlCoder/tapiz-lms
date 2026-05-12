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
      className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${className}`}
      style={{ animation: "var(--animate-fade-in-up)", paddingBottom: 16, borderBottom: "1px solid var(--color-border)", marginBottom: 20 }}
    >
      <div>
        {subtitle && (
          <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 6 }}>
            {subtitle}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {icon && <span style={{ color: "var(--color-primary-300)" }}>{icon}</span>}
          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: "-0.03em",
            color: "var(--color-txt-1)",
          }}>{title}</h2>
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
