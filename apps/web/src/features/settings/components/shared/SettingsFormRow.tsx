import type { ReactNode } from "react";

interface SettingsFormRowProps {
  title: string;
  description: string;
  children: ReactNode;
  danger?: boolean;
}

export function SettingsFormRow({
  title,
  description,
  children,
  danger = false,
}: SettingsFormRowProps) {
  return (
    <section className="grid gap-4 py-5 first:pt-0 last:pb-0 lg:grid-cols-[minmax(13rem,0.32fr)_minmax(0,1fr)] lg:gap-8">
      <div className="min-w-0">
        <h4 className={`text-sm font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>
          {title}
        </h4>
        <p className="mt-1.5 max-w-sm text-xs-plus leading-relaxed text-txt-2">
          {description}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
