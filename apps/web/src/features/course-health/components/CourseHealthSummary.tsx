import { CalendarWeek, ClipboardCheck, Users, WarningTriangle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { Sparkline } from "../../dashboard/components/Sparkline";

function series(values: Array<number | null>, fallback: number): number[] {
  const clean = values.filter((value): value is number => value != null);
  if (clean.length >= 2) return clean.slice(-8);
  return [Math.max(0, fallback - 2), Math.max(0, fallback - 1), fallback, fallback];
}

export function CourseHealthSummary({ health }: { health: CourseHealthResult }) {
  const { t } = useTranslation("analytics");
  const cards = [
    {
      label: t("courseHealth.summary.warnings"), value: health.summary.warningCount, icon: WarningTriangle,
      tone: "var(--color-warn)", soft: "bg-warn/10", spark: series(health.quizzes.map((quiz) => quiz.wrongAnswerPercent), health.summary.warningCount),
      note: t("courseHealthUi.warningsHint"),
    },
    {
      label: t("courseHealth.summary.enrolled"), value: health.enrolledStudents, icon: Users,
      tone: "var(--color-primary-300)", soft: "bg-primary-300/10", spark: series(health.activities.map((activity) => activity.eligibleStudents), health.enrolledStudents),
      note: t("courseHealthUi.enrolledHint"),
    },
    {
      label: t("courseHealth.summary.dueActivities"), value: health.summary.dueActivities, icon: ClipboardCheck,
      tone: "var(--color-signal-400)", soft: "bg-signal-400/10", spark: series(health.activities.map((activity) => activity.completionPercent), health.summary.dueActivities),
      note: t("courseHealthUi.dueHint"),
    },
    {
      label: t("courseHealth.summary.upcoming"), value: health.summary.upcomingDeadlines, icon: CalendarWeek,
      tone: "var(--color-primary-300)", soft: "bg-primary-300/10", spark: series(health.deadlines.map((deadline) => deadline.clusterSize), health.summary.upcomingDeadlines),
      note: t("courseHealthUi.upcomingHint"),
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, tone, soft, spark, note }, index) => (
        <article
          key={label}
          className="group relative overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-300/30 hover:shadow-lg animate-fade-in-up"
          style={{ animationDelay: `${index * 65}ms` }}
        >
          <div aria-hidden className="absolute -right-8 -top-8 size-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-20" style={{ background: tone }} />
          <div className="flex items-start justify-between gap-3">
            <div className={`grid size-10 place-items-center rounded-xl ${soft}`} style={{ color: tone }}><Icon size={19} /></div>
            <Sparkline data={spark} color={tone} />
          </div>
          <p className="mt-5 font-display text-3xl font-semibold tracking-tight text-txt-1">{value}</p>
          <p className="mt-1 text-xs-plus font-semibold text-txt-2">{label}</p>
          <p className="mt-2 text-2xs leading-relaxed text-txt-4">{note}</p>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-ink-300"><span className="block h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, 22 + Number(value) * 5)}%`, background: tone }} /></div>
        </article>
      ))}
    </div>
  );
}
