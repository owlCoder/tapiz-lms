import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, ClipboardCheck, RefreshCw, Wrench } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { SectionHeader, Sparkline, TileDoodle } from "../../features/dashboard";
import { useAuth } from "../../features/auth";
import { useDataQuality } from "../../features/data-quality";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";

export default function DataQualityPage() {
  const { t } = useTranslation("admin");
  const { user } = useAuth();
  const [universityId, setUniversityId] = useState("");
  const [facultyId, setFacultyId] = useState(user?.role === "faculty_manager" ? String(user.facultyId ?? "") : "");
  const scope = user?.role === "faculty_manager" ? { facultyId: Number(facultyId) || undefined } : facultyId ? { facultyId: Number(facultyId) } : universityId ? { universityId: Number(universityId) } : {};
  const quality = useDataQuality(scope);
  const exceptions = quality.exceptions.data?.data ?? [];
  const latestRun = quality.runs.data?.data?.[0];
  const openCount = exceptions.filter((item) => item.status === "open" || item.status === "acknowledged").length;
  const criticalCount = exceptions.filter((item) => item.severity === "critical" || item.severity === "high").length;
  const resolvedCount = exceptions.filter((item) => item.status === "resolved" || item.status === "stale").length;
  const metricPoints = (value: number) => [0, Math.round(value * 0.35), Math.round(value * 0.7), value];
  const metrics = [
    { label: t("centerMetrics.dataQuality.total", { defaultValue: "Total exceptions" }), value: exceptions.length, hint: t("centerMetrics.dataQuality.totalHint", { defaultValue: "Latest scan findings" }), spark: metricPoints(exceptions.length), icon: <ClipboardCheck /> },
    { label: t("centerMetrics.dataQuality.critical", { defaultValue: "Critical / high" }), value: criticalCount, hint: t("centerMetrics.dataQuality.criticalHint", { defaultValue: "Needs attention first" }), spark: metricPoints(criticalCount), icon: <Wrench /> },
    { label: t("centerMetrics.dataQuality.open", { defaultValue: "Open" }), value: openCount, hint: t("centerMetrics.dataQuality.openHint", { defaultValue: "Awaiting action" }), spark: metricPoints(openCount), icon: <RefreshCw /> },
    { label: t("centerMetrics.dataQuality.resolved", { defaultValue: "Resolved / stale" }), value: resolvedCount, hint: latestRun ? `${latestRun.status} · ${new Date(latestRun.finishedAt ?? latestRun.startedAt).toLocaleString()}` : t("centerMetrics.dataQuality.resolvedHint", { defaultValue: "No scan yet" }), spark: metricPoints(resolvedCount), icon: <Check /> },
  ];
  const scopeLabel = useMemo(() => user?.role === "faculty_manager" && facultyId ? `Faculty #${facultyId}` : facultyId ? `Faculty #${facultyId}` : universityId ? `University #${universityId}` : t("centerMetrics.dataQuality.scopeRequired", { defaultValue: "Select a scope to begin" }), [facultyId, universityId, t, user?.role]);
  const run = () => quality.run.mutate();
  const update = (id: number, status: "acknowledged" | "resolved" | "ignored") => {
    const note = status === "resolved" || status === "ignored" ? window.prompt(t("dataQuality.resolutionPrompt")) : null;
    if ((status === "resolved" || status === "ignored") && !note?.trim()) return;
    quality.update.mutate({ id, input: { status, resolutionNote: note } });
  };

  return <div className="min-w-0 space-y-5">
    <PageHeader icon={<Wrench size={18} />} title={t("dataQuality.title")} subtitle={t("dataQuality.subtitle")} actions={<Button variant="primary" icon={<RefreshCw size={14} />} onClick={run} loading={quality.run.isPending} disabled={!scope.facultyId && !scope.universityId}>{t("dataQuality.actions.run")}</Button>} />
    <section className="rounded-2xl border border-border/70 bg-ink-200 p-4 shadow-sm"><div className="text-2xs font-semibold uppercase tracking-wide text-txt-4">{t("centerMetrics.dataQuality.scope", { defaultValue: "Active scope" })}</div><div className="mt-1 text-sm font-semibold text-txt-1">{scopeLabel}</div><div className="mt-1 text-2xs text-txt-4">{t("centerMetrics.dataQuality.scopeHint", { defaultValue: "Exceptions and scans are isolated to this institution or faculty." })}</div></section>
    {user?.role === "super_admin" && <div className="grid gap-3 rounded-2xl border border-border/70 bg-ink-200 p-4 shadow-sm sm:grid-cols-2"><input type="number" min={1} className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={universityId} onChange={(e) => { setUniversityId(e.target.value); setFacultyId(""); }} placeholder={t("dataQuality.universityPlaceholder")} /><input type="number" min={1} className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={facultyId} onChange={(e) => { setFacultyId(e.target.value); setUniversityId(""); }} placeholder={t("dataQuality.facultyPlaceholder")} /></div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ label, value, hint, spark, icon }) => <article key={String(label)} className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-4 shadow-sm"><TileDoodle icon={icon} position="top-right" /><div className="text-2xs font-semibold uppercase tracking-wide text-txt-4">{label}</div><div className="mt-2 text-2xl font-semibold text-txt-1">{value}</div><div className="mt-3 flex items-end justify-between gap-3"><div className="text-2xs text-txt-4">{hint}</div><Sparkline data={spark} color="var(--color-primary-300)" /></div></article>)}
    </div>
    <section><SectionHeader title={t("dataQuality.exceptions")} /><div className="mt-3 overflow-hidden rounded-2xl border border-border bg-ink-200 shadow-sm"><div className="overflow-x-auto"><table className="min-w-190 w-full text-left"><thead className="border-b border-border bg-ink-300"><tr>{[t("dataQuality.columns.check"), t("dataQuality.columns.entity"), t("dataQuality.columns.severity"), t("dataQuality.columns.status"), t("dataQuality.columns.lastSeen"), t("dataQuality.columns.actions")].map((h) => <th key={h} className="px-3 py-2 text-2xs font-semibold text-txt-4">{h}</th>)}</tr></thead><tbody>
      {quality.exceptions.isLoading ? <tr><td colSpan={6}><PageLoadingState size="compact" /></td></tr> : quality.exceptions.isError ? <tr><td colSpan={6} className="px-3 py-10 text-center text-xs text-danger-300">{t("centerMetrics.dataQuality.error", { defaultValue: "Unable to load data quality findings." })}</td></tr> : exceptions.map((item) => <tr key={item.id} className="border-b border-border last:border-0"><td className="px-3 py-3 text-xs font-mono text-txt-1">{item.checkCode}</td><td className="px-3 py-3 text-xs text-txt-3"><div>{item.entityType} #{item.entityId ?? "-"}</div>{item.assigneeId ? <div className="mt-1 text-2xs text-txt-4">{t("centerMetrics.dataQuality.assignedTo", { defaultValue: "Assigned" })} #{item.assigneeId}</div> : null}</td><td className="px-3 py-3 text-xs"><StatusBadge variant={item.severity === "critical" || item.severity === "high" ? "danger" : "warning"} label={item.severity} /></td><td className="px-3 py-3 text-xs"><StatusBadge variant={item.status === "resolved" ? "active" : item.status === "ignored" || item.status === "stale" ? "inactive" : "warning"} label={item.status} /></td><td className="px-3 py-3 text-xs text-txt-4">{new Date(item.lastSeenAt).toLocaleString()}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-2">{item.status === "open" && <Button size="sm" variant="secondary" onClick={() => update(item.id, "acknowledged")}>{t("dataQuality.actions.acknowledge")}</Button>}{(item.status === "open" || item.status === "acknowledged") && <Button size="sm" onClick={() => update(item.id, "resolved")} icon={<Check size={12} />}>{t("dataQuality.actions.resolve")}</Button>}{(item.status === "resolved" || item.status === "ignored" || item.status === "stale") && <Button size="sm" variant="secondary" onClick={() => quality.reopen.mutate(item.id)}>{t("dataQuality.actions.reopen")}</Button>}</div></td></tr>)}
      {!quality.exceptions.isLoading && !quality.exceptions.isError && exceptions.length === 0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-xs text-txt-4">{t("dataQuality.empty")}</td></tr>}
    </tbody></table></div></div></section>
    {quality.runs.isError ? <p className="text-2xs text-danger-300">{t("centerMetrics.dataQuality.runsError", { defaultValue: "Unable to load scan history." })}</p> : latestRun && <p className="text-2xs text-txt-4">{t("dataQuality.lastRun", { status: latestRun.status, count: latestRun.summary.total })}</p>}
  </div>;
}
