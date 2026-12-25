import { Link } from "react-router-dom";
import { ChevronRight } from "@tapizlabs/ui";
import type { DashboardHeroAction } from "./dashboardHero.types";

const ROW_CLASS =
  "tapiz-glass group flex w-full items-center gap-3 rounded-xl p-3.5 text-left transition-colors hover:bg-ink-200";

function ActionContent({ action }: { action: DashboardHeroAction }) {
  return (
    <>
      <span className="tapiz-icon-tile size-9 rounded-lg">
        {action.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug text-txt-1">{action.label}</span>
        {action.meta ? <span className="mt-0.5 line-clamp-2 text-xs text-txt-3">{action.meta}</span> : null}
      </span>
      <ChevronRight size={16} className="shrink-0 text-txt-4 transition-transform group-hover:translate-x-0.5 group-hover:text-txt-1" />
    </>
  );
}

/** The hero's shortcut grid: the most likely next steps, one entry point each. */
export function DashboardHeroActions({ actions }: { actions: DashboardHeroAction[] }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {actions.map((action) =>
        action.to ? (
          <Link key={action.label} to={action.to} className={ROW_CLASS}>
            <ActionContent action={action} />
          </Link>
        ) : (
          <button key={action.label} type="button" onClick={action.onClick} className={ROW_CLASS}>
            <ActionContent action={action} />
          </button>
        ),
      )}
    </div>
  );
}
