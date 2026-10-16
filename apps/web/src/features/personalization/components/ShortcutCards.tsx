import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import type { DashboardShortcut } from "../dashboardCustomization.types";

const CARD_CLASS =
  "tapiz-card tapiz-card-interactive group relative isolate flex w-full items-center gap-3.5 overflow-hidden px-5 py-4.5 text-left no-underline";

function CardContent({ shortcut }: { shortcut: DashboardShortcut }) {
  return (
    <>
      <span className="tapiz-icon-tile size-9 rounded-lg [&_svg]:size-4.5">{shortcut.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-sm font-semibold text-txt-1">{shortcut.label}</span>
        {shortcut.meta ? <span className="mt-0.5 line-clamp-2 text-xs-plus text-txt-3">{shortcut.meta}</span> : null}
      </span>
      <ArrowRight size={16} className="ml-auto shrink-0 text-txt-4 transition-transform group-hover:translate-x-0.5 group-hover:text-txt-1" />
    </>
  );
}

/** Dashboard shortcuts as a card grid (staff dashboards' module section). */
export function ShortcutCards({ shortcuts }: { shortcuts: DashboardShortcut[] }) {
  return (
    <div className="tapiz-stagger grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {shortcuts.map((shortcut) =>
        shortcut.to ? (
          <Link key={shortcut.id} to={shortcut.to} className={CARD_CLASS}>
            <CardContent shortcut={shortcut} />
          </Link>
        ) : (
          <button key={shortcut.id} type="button" onClick={shortcut.onClick} className={CARD_CLASS}>
            <CardContent shortcut={shortcut} />
          </button>
        ),
      )}
    </div>
  );
}
