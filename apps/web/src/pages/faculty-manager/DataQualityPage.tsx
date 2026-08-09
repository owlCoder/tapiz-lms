import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, RefreshCw, Wrench } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { SectionHeader } from "../../features/dashboard";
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
  const run = () => quality.run.mutate();
  const update = (id: number, status: "acknowledged" | "resolved" | "ignored") => {
    const note = status === "resolved" || status === "ignored" ? window.prompt(t("dataQuality.resolutionPrompt")) : null;
    if ((status === "resolved" || status === "ignored") && !note?.trim()) return;
    quality.update.mutate({ id, input: { status, resolutionNote: note } });
  };

  return <div className="min-w-0 space-y-5">
    <PageHeader icon={<Wrench size={18} />} title={t("dataQuality.title")} subtitle={t("dataQuality.subtitle")} actions={<Button variant="primary" icon={<RefreshCw size={14} />} onClick={run} loading={quality.run.isPending} disabled={!scope.facultyId && !scope.universityId}>{t("dataQuality.actions.run")}</Button>} />
    {user?.role === "super_admin" && <div className="grid gap-3 sm:grid-cols-2"><input type="number" min={1} className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={universityId} onChange={(e) => { setUniversityId(e.target.value); setFacultyId(""); }} placeholder={t("dataQuality.universityPlaceholder")} /><input type="number" min={1} className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={facultyId} onChange={(e) => { setFacultyId(e.target.value); setUniversityId(""); }} placeholder={t("dataQuality.facultyPlaceholder")} /></div>}
    <section><SectionHeader title={t("dataQuality.exceptions")} /><div className="mt-3 overflow-hidden rounded-lg border border-border bg-ink-200"><div className="overflow-x-auto"><table className="min-w-190 w-full text-left"><thead className="border-b border-border bg-ink-300"><tr>{[t("dataQuality.columns.check"), t("dataQuality.columns.entity"), t("dataQuality.columns.severity"), t("dataQuality.columns.status"), t("dataQuality.columns.lastSeen"), t("dataQuality.columns.actions")].map((h) => <th key={h} className="px-3 py-2 text-2xs font-semibold text-txt-4">{h}</th>)}</tr></thead><tbody>
      {quality.exceptions.isLoading ? <tr><td colSpan={6}><PageLoadingState size="compact" /></td></tr> : (quality.exceptions.data?.data ?? []).map((item) => <tr key={item.id} className="border-b border-border last:border-0"><td className="px-3 py-3 text-xs text-txt-1">{item.checkCode}</td><td className="px-3 py-3 text-xs text-txt-3">{item.entityType} #{item.entityId ?? "-"}</td><td className="px-3 py-3 text-xs"><StatusBadge variant={item.severity === "critical" || item.severity === "high" ? "danger" : "warning"} label={item.severity} /></td><td className="px-3 py-3 text-xs"><StatusBadge variant={item.status === "resolved" ? "active" : item.status === "ignored" ? "inactive" : "warning"} label={item.status} /></td><td className="px-3 py-3 text-xs text-txt-4">{new Date(item.lastSeenAt).toLocaleString()}</td><td className="px-3 py-3"><div className="flex gap-2">{item.status === "open" && <Button size="sm" variant="secondary" onClick={() => update(item.id, "acknowledged")}>{t("dataQuality.actions.acknowledge")}</Button>}{(item.status === "open" || item.status === "acknowledged") && <Button size="sm" onClick={() => update(item.id, "resolved")} icon={<Check size={12} />}>{t("dataQuality.actions.resolve")}</Button>}{(item.status === "resolved" || item.status === "ignored") && <Button size="sm" variant="secondary" onClick={() => quality.reopen.mutate(item.id)}>{t("dataQuality.actions.reopen")}</Button>}</div></td></tr>)}
      {!quality.exceptions.isLoading && !(quality.exceptions.data?.data.length) && <tr><td colSpan={6} className="px-3 py-10 text-center text-xs text-txt-4">{t("dataQuality.empty")}</td></tr>}
    </tbody></table></div></div></section>
    {quality.runs.data?.data?.[0] && <p className="text-2xs text-txt-4">{t("dataQuality.lastRun", { status: quality.runs.data.data[0].status, count: quality.runs.data.data[0].summary.total })}</p>}
  </div>;
}
