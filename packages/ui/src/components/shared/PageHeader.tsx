import type { BaseProps } from "../../types";
import type { ReactNode } from "react";

export interface PageHeaderProps extends BaseProps {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  action?: ReactNode;
  actions?: ReactNode;
  /** Contextual content shown on the right, usually InfoBanner or a picker. */
  aside?: ReactNode;
  icon?: ReactNode;
  banner?: ReactNode;
  breadcrumbs?: ReactNode;
  meta?: ReactNode;

  variant?: "default" | "enterprise";
}

export function PageHeader({
  title,
  subtitle,
  description,
  action,
  actions,
  aside,
  icon,
  banner,
  breadcrumbs,
  meta,
  className = "",
  variant = "default",
}: PageHeaderProps) {
  const resolvedActions = actions ?? action;
  // Default = editorial: card surface with a quiet accent glow, ink icon tile, serif title.
  const variantClass = variant === "enterprise"
    ? "border border-(--tapiz-border-strong) bg-(--tapiz-bg-surface-raised) shadow-(--tapiz-shadow-md)"
    : "tapiz-page-header";

  return (
    <div className={`page-header relative isolate mb-5 overflow-hidden rounded-(--tapiz-radius-card) p-5 sm:p-7 animate-fade-in-up ${variantClass} ${className}`.trim()}>
      {icon ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <span className="absolute -right-10 -top-12 h-32 w-32 rotate-12 tapiz-glyph-soft [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.7]">
            {icon}
          </span>
        </div>
      ) : null}

      <div className="relative z-10 flex flex-col gap-3">
        {breadcrumbs ? <div className="text-xs font-medium text-(--tapiz-text-muted)">{breadcrumbs}</div> : null}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="flex min-w-0 items-start gap-4">
            {icon ? (
              <span className="tapiz-icon-tile mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 className="font-editorial text-[1.75rem] leading-[1.1] text-(--tapiz-text-primary) sm:text-[2.125rem]">
                {title}
              </h2>
              {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-(--tapiz-text-secondary)">{subtitle}</p> : null}
              {description ? <div className="mt-2 max-w-3xl text-sm leading-6 text-(--tapiz-text-secondary)">{description}</div> : null}
              {meta ? <div className="mt-3 text-xs font-medium text-(--tapiz-text-disabled)">{meta}</div> : null}
              {resolvedActions ? (
                <div className="mt-4 flex flex-wrap gap-2 [&_button]:min-h-10">
                  {resolvedActions}
                </div>
              ) : null}
            </div>
          </div>
          {aside ? <div className="w-full shrink-0 lg:w-[40%] lg:max-w-md">{aside}</div> : null}
        </div>
        {banner}
      </div>
    </div>
  );
}
