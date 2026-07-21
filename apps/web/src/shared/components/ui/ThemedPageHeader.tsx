import type { ReactNode } from "react";

export interface ThemedPageHeaderProps {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  action?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  icon?: ReactNode;
  banner?: ReactNode;
  breadcrumbs?: ReactNode;
  meta?: ReactNode;
  variant?: "default" | "enterprise";
  className?: string;
}

export function ThemedPageHeader({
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
}: ThemedPageHeaderProps) {
  const resolvedActions = actions ?? action;

  return (
    <div className={`page-header relative isolate mb-5 overflow-hidden animate-fade-in-up ${className}`.trim()}>
      {icon ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <span className="absolute -right-5 -top-7 h-28 w-28 rotate-12 opacity-[0.075] [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.8]">
            {icon}
          </span>
          <span className="absolute -bottom-9 left-[42%] h-20 w-20 -rotate-12 opacity-[0.045] [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.8]">
            {icon}
          </span>
        </div>
      ) : null}

      <div className="relative z-10 flex flex-col gap-3">
        {breadcrumbs ? <div className="text-xs font-medium text-txt-3">{breadcrumbs}</div> : null}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {icon ? (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-txt-1 sm:text-3xl">{title}</h2>
              {subtitle ? <p className="mt-1 text-sm leading-relaxed text-txt-3">{subtitle}</p> : null}
              {description ? <div className="mt-2 max-w-3xl text-sm leading-6 text-txt-3">{description}</div> : null}
              {meta ? <div className="mt-3 text-xs font-medium text-txt-4">{meta}</div> : null}
              {resolvedActions ? (
                <div className="mt-3 flex flex-wrap gap-2 [&_button]:min-h-9">
                  {resolvedActions}
                </div>
              ) : null}
            </div>
          </div>
          {aside ? <div className="w-full shrink-0 lg:w-[42%]">{aside}</div> : null}
        </div>
        {banner}
      </div>
    </div>
  );
}
