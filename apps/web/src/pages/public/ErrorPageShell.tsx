import type { ReactNode } from "react";
import { LmsMark } from "../../shared/components/ui/LmsMark";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";
import { WeekStrip } from "../../shared/components/ui/WeekStrip";
import "./error-shell.css";

interface ErrorPageShellProps {
  /** Large status code; omit for icon-led pages (e.g. update prompt). */
  code?: string;
  icon?: ReactNode;
  title: string;
  subtitle: string;
  tag: string;
  actions: ReactNode;
}

/** Shared full-screen shell for 403/404/500 pages. Plain <a>: it also renders outside the router. */
export function ErrorPageShell({ code, icon, title, subtitle, tag, actions }: ErrorPageShellProps) {
  return (
    <div className="err">
      <a href="/" className="err__brand">
        <LmsMark size={32} />
        Tapiz LMS
      </a>

      <div className="err__card animate-fade-in-up">
        <div className="err__head">
          {code ? <p className="err__code">{code}</p> : <span className="err__icon">{icon}</span>}
          {/* The week that is missing from the semester. */}
          <WeekStrip gap={9} />
        </div>
        <div className="err__body">
          <span className="err__tag">{tag}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          <div className="err__actions">{actions}</div>
        </div>
      </div>

      <div className="err__foot">
        <PoweredBy />
      </div>
    </div>
  );
}
