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

/** The first line of a page: what it is and what can be done there. */
export function PageHeader({
  title,
  subtitle,
  description,
  action,
  actions,
  aside,
  banner,
  breadcrumbs,
  meta,
  className = "",
  variant = "default",
}: PageHeaderProps) {
  const resolvedActions = actions ?? action;
  // `enterprise` wraps the whole block in a card.
  const variantClass = variant === "enterprise" ? "tapiz-card p-4" : "";

  return (
    <div className={`page-header mb-4 flex flex-wrap items-end gap-3 ${variantClass} ${className}`.trim()}>
      {breadcrumbs ? <div className="w-full text-xs font-semibold text-(--tapiz-text-muted)">{breadcrumbs}</div> : null}
      <div className="min-w-0 flex-1 basis-56" data-help="title">
        <h1 className="tapiz-page-title">{title}</h1>
        {subtitle ? <p className="max-w-2xl text-sm text-(--tapiz-text-muted)">{subtitle}</p> : null}
        {description ? <div className="max-w-3xl text-sm text-(--tapiz-text-secondary)">{description}</div> : null}
        {meta ? <div className="mt-1 text-xs font-medium text-(--tapiz-text-muted)">{meta}</div> : null}
      </div>
      {resolvedActions ? (
        <div data-help="actions" className="flex flex-wrap items-center gap-2">{resolvedActions}</div>
      ) : null}
      {aside ? <div className="min-w-0 empty:hidden max-lg:w-full lg:max-w-md">{aside}</div> : null}
      {banner ? <div className="w-full">{banner}</div> : null}
    </div>
  );
}
