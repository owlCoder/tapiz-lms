import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, ClipboardCheck, EmptyState, FormError, Panel, RefreshCw, Select, Textarea, WarningTriangle } from "@tapizlabs/ui";
import { useAuth } from "../../features/auth";
import { useFacultiesByUniversity, useUniversities } from "../../features/admin";
import { useDataQuality } from "../../features/data-quality";
import { DataQualityRow } from "../../features/data-quality/components/DataQualityRow";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { StatTiles } from "../../shared/components/ui/StatTiles";
import { FormDialog } from "../../shared/components/ui/FormDialog";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

export default function DataQualityPage() {
  const { t } = useTranslation("admin");
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const [universityId, setUniversityId] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [resolutionId, setResolutionId] = useState<number | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");
  const { data: universities = [], isLoading: universitiesLoading } = useUniversities(isSuperAdmin);
  const { data: faculties = [], isLoading: facultiesLoading } = useFacultiesByUniversity(universityId ? Number(universityId) : null);
  const scope = user?.role === "faculty_manager"
    ? { facultyId: user.facultyId ?? undefined }
    : facultyId ? { facultyId: Number(facultyId) } : universityId ? { universityId: Number(universityId) } : {};
  const hasScope = Boolean(scope.facultyId || scope.universityId);
  const quality = useDataQuality(scope);

  const exceptions = quality.exceptions.data?.data ?? [];
  const latestRun = quality.runs.data?.data?.[0];
  const openCount = exceptions.filter((item) => item.status === "open" || item.status === "acknowledged").length;
  const criticalCount = exceptions.filter((item) => item.severity === "critical" || item.severity === "high").length;
  const resolvedCount = exceptions.filter((item) => item.status === "resolved" || item.status === "stale").length;
  const update = (id: number, status: "acknowledged" | "resolved") => {
    if (status === "resolved") {
      setResolutionId(id);
      setResolutionNote("");
      return;
    }
    quality.update.mutate({ id, input: { status } });
  };

  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title={t("dataQuality.title")} subtitle={t("dataQuality.subtitle")}>
        <Button variant="primary" icon={<RefreshCw size={14} />} onClick={() => quality.run.mutate()} loading={quality.run.isPending} disabled={!hasScope}>
          {t("dataQuality.actions.run")}
        </Button>
      </ScreenTitle>

      {isSuperAdmin ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Select aria-label={t("dataQuality.universityLabel")} className="w-full" value={universityId} onChange={(e) => { setUniversityId(e.target.value); setFacultyId(""); }} disabled={universitiesLoading}>
            <option value="">{universitiesLoading ? t("dataQuality.loadingUniversities") : t("dataQuality.chooseUniversity")}</option>
            {universities.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
          </Select>
          <Select aria-label={t("dataQuality.facultyLabel")} className="w-full" value={facultyId} onChange={(e) => setFacultyId(e.target.value)} disabled={!universityId || facultiesLoading || faculties.length === 0}>
            <option value="">{!universityId ? t("dataQuality.chooseUniversityFirst") : facultiesLoading ? t("dataQuality.loadingFaculties") : faculties.length === 0 ? t("dataQuality.noFaculties") : t("dataQuality.allFaculties")}</option>
            {faculties.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
          </Select>
        </div>
      ) : null}

      {hasScope ? (
        <StatTiles
          items={[
            { label: t("centerMetrics.dataQuality.total"), value: exceptions.length },
            { label: t("centerMetrics.dataQuality.critical"), value: criticalCount, tone: criticalCount ? "warn" : undefined },
            { label: t("centerMetrics.dataQuality.open"), value: openCount },
            { label: t("centerMetrics.dataQuality.resolved"), value: resolvedCount },
          ]}
        />
      ) : null}

      <div data-help="table">
        <Panel title={t("dataQuality.exceptions")} icon={<ClipboardCheck size={16} />} count={exceptions.length}>
          {!hasScope ? (
            <EmptyState size="compact" surface={false} icon={<ClipboardCheck size={20} />} title={t("centerMetrics.dataQuality.scopeRequired")} />
          ) : quality.exceptions.isLoading ? (
            <PageLoadingState size="compact" />
          ) : quality.exceptions.isError ? (
            <EmptyState size="compact" surface={false} icon={<WarningTriangle size={20} />} title={t("centerMetrics.dataQuality.error")} />
          ) : exceptions.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Check size={20} />} title={t("dataQuality.empty")} />
          ) : (
            <ul>
              {exceptions.map((item) => <DataQualityRow key={item.id} item={item} onUpdate={update} onReopen={(id) => quality.reopen.mutate(id)} />)}
            </ul>
          )}
        </Panel>
      </div>

      {quality.runs.isError ? (
        <FormError message={t("centerMetrics.dataQuality.runsError")} />
      ) : latestRun ? (
        <p className="text-xs text-txt-3">{t("dataQuality.lastRun", { status: latestRun.status, count: latestRun.summary.total })}</p>
      ) : null}

      {resolutionId !== null ? (
        <FormDialog
          title={t("dataQuality.resolveTitle")}
          subtitle={t("dataQuality.resolutionPrompt")}
          icon={<Check size={18} />}
          saveLabel={t("dataQuality.actions.confirm")}
          cancelLabel={t("dataQuality.actions.cancel")}
          saving={quality.update.isPending}
          disabled={!resolutionNote.trim()}
          onSubmit={() => quality.update.mutate({ id: resolutionId, input: { status: "resolved", resolutionNote: resolutionNote.trim() } }, { onSuccess: () => setResolutionId(null) })}
          onClose={() => setResolutionId(null)}
        >
          <label className="block text-xs font-semibold text-txt-2">
            {t("dataQuality.resolutionLabel")}
            <Textarea autoFocus rows={4} className="mt-1.5" value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} placeholder={t("dataQuality.resolutionPlaceholder")} />
          </label>
        </FormDialog>
      ) : null}
    </div>
  );
}
