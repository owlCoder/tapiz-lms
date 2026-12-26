import { Link } from "react-router-dom";
import type { DashboardHeroAction } from "./dashboardHero.types";

const CLASS = "btn-secondary h-9 gap-1.5 px-3 py-0 text-xs [&_svg]:size-3.5";

/** The header's shortcuts: the most likely next steps, one button each. */
export function DashboardHeroActions({ actions }: { actions: DashboardHeroAction[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) =>
        action.to ? (
          <Link key={action.label} to={action.to} title={action.meta} className={CLASS}>
            <span aria-hidden="true">{action.icon}</span>
            {action.label}
          </Link>
        ) : (
          <button key={action.label} type="button" title={action.meta} onClick={action.onClick} className={CLASS}>
            <span aria-hidden="true">{action.icon}</span>
            {action.label}
          </button>
        ),
      )}
    </div>
  );
}
