import type { CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Activity, Clock, Link2, WarningTriangle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { Sparkline } from "../../dashboard/components/Sparkline";

export function CourseDesignSummary({ workspace }: { workspace: CourseDesignWorkspace }) {
  const { t } = useTranslation("courseDesign");
  const workload = workspace.workload.planned
    .filter((bucket) => bucket.key !== "unscheduled")
    .map((bucket) => bucket.totalMinutes);
  const warnings = workspace.diagnostics.filter((item) => item.severity !== "info").length;
  const prerequisites = workspace.edges.filter((edge) => edge.type === "prerequisite").length;
  const totalMinutes = workspace.nodes.reduce((sum, node) => sum + node.plannedEstimatedMinutes, 0);
  const contentTrend = workspace.nodes.reduce<number[]>((values, node) => {
    values.push((values[values.length - 1] ?? 0) + (node.kind === "syllabus" ? 0 : 1));
    return values;
  }, [0]);

  const cards = [
    {
      label: t("summary.content"),
      value: workspace.nodes.length,
      description: t("summary.contentDescription"),
      icon: Activity,
      tone: "var(--color-primary-300)",
      iconClass: "bg-primary-300/10",
      trend: contentTrend,
    },
    {
      label: t("summary.connections"),
      value: prerequisites,
      description: t("summary.connectionsDescription"),
      icon: Link2,
      tone: "var(--color-signal-400)",
      iconClass: "bg-signal-400/10",
      trend: prerequisites > 0 ? [0, Math.ceil(prerequisites / 3), Math.ceil(prerequisites / 2), prerequisites] : [0, 0, 0, 0],
    },
    {
      label: t("summary.workload"),
      value: t("summary.hours", { value: Math.round(totalMinutes / 6) / 10 }),
      description: t("summary.workloadDescription"),
      icon: Clock,
      tone: "var(--color-primary-300)",
      iconClass: "bg-primary-300/10",
      trend: workload.length > 1 ? workload : [0, workload[0] ?? 0],
    },
    {
      label: t("summary.signals"),
      value: warnings,
      description: t("summary.signalsDescription"),
      icon: WarningTriangle,
      tone: warnings > 0 ? "var(--color-warn)" : "var(--color-good)",
      iconClass: warnings > 0 ? "bg-warn/10" : "bg-good/10",
      trend: warnings > 0 ? [0, warnings, Math.max(0, warnings - 1), warnings] : [0, 0, 0, 0],
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, description, icon: Icon, tone, iconClass, trend }, index) => (
        <article
          key={label}
          className="group relative isolate flex min-h-[178px] flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-300/30 hover:shadow-lg animate-fade-in-up"
          style={{ animationDelay: `${index * 55}ms` }}
        >
          <div aria-hidden className="absolute -right-10 -top-10 -z-10 size-28 rounded-full opacity-10 blur-3xl transition duration-300 group-hover:scale-125 group-hover:opacity-20" style={{ background: tone }} />
          <div className="flex items-start justify-between gap-3">
            <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-txt-4">{label}</p>
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${iconClass}`} style={{ color: tone }}><Icon size={18} /></span>
          </div>
          <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-txt-1">{value}</p>
          <div className="mt-auto flex min-h-10 items-end justify-between gap-3 pt-4">
            <p className="max-w-[62%] text-xs leading-relaxed text-txt-4">{description}</p>
            <Sparkline data={trend} color={tone} />
          </div>
        </article>
      ))}
    </div>
  );
}
