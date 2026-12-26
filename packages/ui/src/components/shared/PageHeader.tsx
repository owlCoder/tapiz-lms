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
  // Default: plain page heading on the canvas, actions on the right. `enterprise` keeps a panel.
  const variantClass = variant === "enterprise"
    ? "rounded-(--tapiz-radius-card) border border-(--tapiz-border-strong) bg-(--tapiz-bg-surface-raised) p-5 shadow-(--tapiz-shadow-md)"
    : "";

  return (
    <div className={`page-header mb-4 animate-fade-in-up ${variantClass} ${className}`.trim()}>
      <div className="flex flex-col gap-3">
        {breadcrumbs ? <div className="text-xs font-semibold text-(--tapiz-text-muted)">{breadcrumbs}</div> : null}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2.5 text-2xl font-bold leading-tight tracking-tight text-(--tapiz-text-primary) [&_svg]:size-6 [&_svg]:shrink-0">
              {icon ? <span aria-hidden="true" className="inline-flex">{icon}</span> : null}
              {title}
            </h1>
            {subtitle ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-(--tapiz-text-muted)">{subtitle}</p> : null}
            {description ? <div className="mt-1.5 max-w-3xl text-sm leading-6 text-(--tapiz-text-secondary)">{description}</div> : null}
            {meta ? <div className="mt-2 text-xs font-medium text-(--tapiz-text-muted)">{meta}</div> : null}
          </div>
          {resolvedActions ? (
            <div className="flex shrink-0 flex-wrap gap-2 [&_button]:min-h-10">{resolvedActions}</div>
          ) : null}
          {aside ? <div className="w-full shrink-0 lg:w-[40%] lg:max-w-md">{aside}</div> : null}
        </div>
        {banner}
      </div>
    </div>
  );
}
