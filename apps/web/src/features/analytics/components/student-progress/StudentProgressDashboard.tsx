// Presentational per-student progress dashboard.
// Renders summary KPIs, a cumulative attendance-rate trend, and a per-session
// present/absent breakdown for a single student. Receives already-shaped data.
import type { ReactNode } from "react";
import { KpiCard } from "../cards";
import { EmptyState } from "../../../../shared/components/shared/EmptyState";
import { Activity, BarChart, History, Calendar } from "../../../../shared/components/icons";
import { useNamespace } from "../../../../i18n/useNamespace";
import { StudentRateTrendChart } from "./StudentRateTrendChart";
import { StudentSessionBarChart } from "./StudentSessionBarChart";
import type {
  StudentProgressPoint,
  StudentProgressSummary,
} from "../../utils/studentProgressSeries";

export interface StudentProgressDashboardProps {
  series: StudentProgressPoint[];
  summary: StudentProgressSummary;
  loading?: boolean;
  subjectName?: string;
}

interface PanelProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  children: ReactNode;
}

function Panel({ icon, title, subtitle, children }: PanelProps) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-5">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          {icon}
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <p className="text-xs text-primary-600 mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="h-72">{children}</div>
    </div>
  );
}

export function StudentProgressDashboard({
  series,
  summary,
  loading = false,
  subjectName,
}: StudentProgressDashboardProps) {
  const { t } = useNamespace("analytics");

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card py-5 animate-pulse">
              <div className="h-8 bg-ink-400 rounded w-1/2 mx-auto" />
              <div className="h-3 bg-ink-400 rounded w-2/3 mx-auto mt-3" />
            </div>
          ))}
        </div>
        <div className="card h-72 animate-pulse" />
      </div>
    );
  }

  if (summary.total === 0 || series.length === 0) {
    return <EmptyState message={t("studentProgress.empty")} icon={<Activity size={22} />} />;
  }

  const rateColor =
    summary.rate >= 75 ? "text-signal-400" : summary.rate >= 50 ? "text-primary-600" : "text-warn";

  return (
    <div className="space-y-5 animate-fade-in-up">
      {subjectName && (
        <div className="flex items-center gap-2 kicker text-txt-3">
          <Calendar size={13} className="text-primary-300" />
          <span>{t("studentProgress.scopedTo", { subject: subjectName })}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <KpiCard
          label={t("studentProgress.kpi.rate")}
          value={`${summary.rate}%`}
          color={rateColor}
        />
        <KpiCard
          label={t("studentProgress.kpi.present")}
          value={summary.present}
          sub={t("studentProgress.kpi.ofSessions", { count: summary.total })}
          color="text-signal-400"
          delay={60}
        />
        <KpiCard
          label={t("studentProgress.kpi.absent")}
          value={summary.absent}
          color="text-warn"
          delay={120}
        />
      </div>

      <Panel
        icon={<History size={16} />}
        title={t("studentProgress.rateTrend.title")}
        subtitle={t("studentProgress.rateTrend.subtitle")}
      >
        <StudentRateTrendChart points={series} />
      </Panel>

      <Panel
        icon={<BarChart size={16} />}
        title={t("studentProgress.sessions.title")}
        subtitle={t("studentProgress.sessions.subtitle")}
      >
        <StudentSessionBarChart points={series} />
      </Panel>
    </div>
  );
}
