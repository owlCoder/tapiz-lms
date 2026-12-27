import type { ReactNode } from "react";
import {
  BarChart, Bell, Book, Calendar, CheckSquare, Clipboard, Clock, CreditCard, Faculty, FileText, Folder, Inbox, Info, Layers, Mail, Monitor, Search, Users,
} from "../icons/index";
import type { EmptyStateGlyphName } from "./EmptyStateGlyph";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  message?: string;
  /** The icon in the drawing. It should name what is missing. */
  icon?: ReactNode;
  /** Picks a fitting icon when no `icon` is given. */
  glyph?: EmptyStateGlyphName;
  action?: ReactNode;
  /**
   * `compact` suits a panel, table or dialog. `inline` is one dashed row, for places
   * where the drawing would crowd the page, such as an empty day in an agenda.
   */
  size?: "inline" | "compact" | "default" | "large";
  /** Split is intended for full-width page empty states with a supporting rail. */
  layout?: "centered" | "split";
  /**
   * Draws the bordered card behind the state. Turn it off when the caller already
   * renders one: nesting two surfaces is what makes an empty region look bolted on
   * rather than like the card's own content.
   */
  surface?: boolean;
  aside?: ReactNode;
  className?: string;
}

const GLYPH_ICONS: Record<EmptyStateGlyphName, typeof Inbox> = {
  empty: Inbox,
  documents: FileText,
  grades: BarChart,
  attendance: CheckSquare,
  people: Users,
  schedule: Clock,
  search: Search,
  building: Faculty,
  layers: Layers,
  fetching: Inbox,
  knowledge: Book,
  forms: Clipboard,
  materials: Folder,
  timetable: Calendar,
  messages: Mail,
  notifications: Bell,
  billing: CreditCard,
  media: Monitor,
};

const BAR = "block h-1.5 rounded-full bg-(--tapiz-bg-surface-muted)";
const GHOST = "absolute inset-x-4 h-6 border border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) opacity-60";

/** A row waiting to be filled: the icon of what is missing, between two faint neighbours. */
function EmptyDrawing({ icon, small }: { icon: ReactNode; small: boolean }) {
  return (
    <div aria-hidden="true" className={`relative py-2.5 ${small ? "mb-3 w-40" : "mb-4 w-48"}`}>
      <span className={`${GHOST} top-0 rounded-t-xl`} />
      <span className={`${GHOST} bottom-0 rounded-b-xl`} />
      <div className="relative flex items-center gap-3 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-2.5 shadow-(--tapiz-card-shadow)">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tapiz-accent) text-(--tapiz-on-accent) [&_svg]:size-4.5">
          {icon}
        </span>
        <span className="flex-1 space-y-2">
          <span className={BAR} />
          <span className={`${BAR} w-2/3`} />
        </span>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  message,
  icon,
  glyph = "empty",
  action,
  size = "default",
  layout = "centered",
  surface = true,
  aside,
  className = "",
}: EmptyStateProps) {
  const resolvedTitle = title ?? message ?? "No data";
  const Fallback = GLYPH_ICONS[glyph];
  const mark = icon ?? <Fallback />;

  if (size === "inline") {
    return (
      <div className={`flex min-h-13 flex-wrap items-center gap-3 rounded-(--tapiz-radius-card) border border-dashed border-(--tapiz-card-border) px-3 py-2 ${className}`.trim()}>
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-3 [&_svg]:size-4">
          {mark}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-txt-3">{resolvedTitle}</p>
          {description ? <p className="text-xs text-txt-3">{description}</p> : null}
        </div>
        {action}
      </div>
    );
  }

  const isSplit = layout === "split" && Boolean(aside);
  const sizeClass = size === "compact" ? "px-5 py-7" : size === "large" ? "min-h-96 px-7 py-14" : "px-6 py-12";

  const content = (
    <>
      <EmptyDrawing icon={mark} small={size === "compact"} />
      <p className={`font-semibold text-txt-1 ${size === "compact" ? "text-sm" : "text-base"}`}>{resolvedTitle}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-txt-3">{description}</p>
      ) : null}
      {action ? <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </>
  );

  return (
    <div className={`relative isolate overflow-hidden text-center ${surface ? "tapiz-card" : ""} ${isSplit ? "grid min-h-96 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]" : `flex flex-col items-center justify-center ${sizeClass}`} ${className}`.replace(/\s+/g, " ").trim()}>
      {isSplit ? (
        <>
          <div className="flex flex-col items-center justify-center px-7 py-14">{content}</div>
          <aside className="flex flex-col justify-center border-t border-border/55 bg-ink-100/28 p-5 text-left lg:border-l lg:border-t-0">
            {aside}
          </aside>
        </>
      ) : content}
    </div>
  );
}

export function ErrorState({
  title = "Failed to load",
  error,
}: {
  title?: string;
  error: Error | null;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-warn/40 bg-ink-200/80 px-5 py-10 text-center shadow-sm">
      <div className="mb-4 flex justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-warn/30 bg-warn/10 text-warn">
          <Info size={20} />
        </span>
      </div>
      <p className="font-display text-base font-semibold text-warn">{title}</p>
      {error ? <p className="mt-2 text-sm text-txt-3">{error.message}</p> : null}
    </div>
  );
}
