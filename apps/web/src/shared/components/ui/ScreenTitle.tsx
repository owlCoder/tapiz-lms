interface ScreenTitleProps {
  title: string;
  /** Only when it adds a fact, such as a count. */
  subtitle?: string;
  /** The actions of the screen. */
  children?: import("react").ReactNode;
}

/** The first line of a page: what it is and what can be done there. */
export function ScreenTitle({ title, subtitle, children }: ScreenTitleProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div data-help="title" className="min-w-0 flex-1 basis-56">
        <h1 className="text-2xl font-bold tracking-tight text-txt-1">{title}</h1>
        {subtitle && <p className="text-sm text-txt-3">{subtitle}</p>}
      </div>
      {children && <div data-help="actions" className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
