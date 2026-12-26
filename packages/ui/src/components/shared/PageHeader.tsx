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
  // Default: a heading on the canvas with its icon in an ink tile, then actions and the
  // contextual aside on the same line. `enterprise` wraps the whole block in a card.
  const variantClass = variant === "enterprise" ? "tapiz-card p-5" : "";

  return (
    <div className={`page-header mb-5 animate-fade-in-up ${variantClass} ${className}`.trim()}>
      <div className="flex flex-col gap-3">
        {breadcrumbs ? <div className="text-xs font-semibold text-(--tapiz-text-muted)">{breadcrumbs}</div> : null}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            {icon ? (
              <span aria-hidden="true" className="tapiz-icon-tile size-12 rounded-2xl [&_svg]:size-6">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              <h1 className="tapiz-page-title">{title}</h1>
              {subtitle ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-(--tapiz-text-muted)">{subtitle}</p> : null}
              {description ? <div className="mt-1.5 max-w-3xl text-sm leading-6 text-(--tapiz-text-secondary)">{description}</div> : null}
              {meta ? <div className="mt-2 text-xs font-medium text-(--tapiz-text-muted)">{meta}</div> : null}
            </div>
          </div>
          {resolvedActions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2.5 [&_button]:min-h-10">{resolvedActions}</div>
          ) : null}
          {aside ? <div className="w-full min-w-0 shrink-0 lg:w-auto lg:max-w-md">{aside}</div> : null}
        </div>
        {banner}
      </div>
    </div>
  );
}
