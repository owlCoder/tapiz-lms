import { useState } from "react";
import type { CourseDesignNode, CourseDesignPlan } from "@tapizlabs/sdk/course-design";
import { Activity, BaseModal, Button, CalendarWeek, Check, ConfirmDialog, FormError, InfoBanner, RotateCcw } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { StatTiles } from "../../../shared/components/ui/StatTiles";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useCourseDesign } from "../hooks/useCourseDesign";
import { CourseDesignNodeDialog } from "./CourseDesignNodeDialog";
import { CourseDraftChanges } from "./CourseDraftChanges";
import { CourseStructureMap } from "./CourseStructureMap";
import { CourseWorkloadPlan } from "./CourseWorkloadPlan";

type Overlay = "changes" | "workload";

/** The plan of one subject: a draft that is checked, then published. */
export function CourseDesignWorkspace({ subjectId, subjectName }: { subjectId: number; subjectName: string }) {
  const { t } = useNamespace("courseDesign");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const { query, saveDraft, discardDraft, publish } = useCourseDesign(subjectId);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [selectedNode, setSelectedNode] = useState<CourseDesignNode | null>(null);
  const [confirm, setConfirm] = useState<"publish" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workspace = query.data;

  if (query.isLoading || !workspace) {
    return (
      <>
        <ScreenTitle title={t("page.title")} subtitle={subjectName} />
        {query.isError ? <FormError message={t("errors.load")} /> : <PageLoadingState />}
      </>
    );
  }

  const warnings = workspace.diagnostics.filter((item) => item.severity !== "info").length;
  const critical = workspace.diagnostics.some((item) => item.severity === "critical");
  const minutes = workspace.nodes.reduce((sum, node) => sum + node.plannedEstimatedMinutes, 0);

  const save = (plan: CourseDesignPlan, close = false) => {
    setError(null);
    saveDraft.mutate({ version: workspace.version, plan }, {
      onSuccess: () => { if (close) setSelectedNode(null); showToast(t("messages.saved"), true); },
      onError: (cause) => setError(resolveApiError(cause, t("errors.save"))),
    });
  };
  const run = (action: "publish" | "discard") => {
    setConfirm(null);
    const mutation = action === "publish" ? publish : discardDraft;
    mutation.mutate(undefined, {
      onSuccess: () => showToast(t(action === "publish" ? "messages.published" : "messages.discarded"), true),
      onError: (cause) => showToast(resolveApiError(cause, t(`errors.${action}`)), false),
    });
  };

  return (
    <>
      <ScreenTitle
        title={t("page.title")}
        subtitle={`${subjectName} · ${t("workspace.version", { value: workspace.version })} · ${t(workspace.hasDraft ? "status.draft" : "status.published")}`}
      >
        <Button variant="secondary" icon={<CalendarWeek size={16} />} onClick={() => setOverlay("workload")}>{t("tabs.workloadCompact")}</Button>
        {workspace.changes.length > 0 && (
          <Button variant="secondary" icon={<Activity size={16} />} onClick={() => setOverlay("changes")}>{`${t("tabs.changesCompact")} (${workspace.changes.length})`}</Button>
        )}
        {workspace.hasDraft && (
          <>
            <Button variant="ghost" icon={<RotateCcw size={16} />} loading={discardDraft.isPending} onClick={() => setConfirm("discard")}>{t("actions.discard")}</Button>
            <Button variant="primary" icon={<Check size={16} />} loading={publish.isPending} disabled={critical} onClick={() => setConfirm("publish")}>{t("actions.publish")}</Button>
          </>
        )}
      </ScreenTitle>
      {workspace.hasDraft && <InfoBanner text={t("workspace.draftBanner", { count: workspace.changes.length })} />}
      {!selectedNode && <FormError message={error} />}
      <StatTiles
        items={[
          { label: t("summary.content"), value: workspace.nodes.length },
          { label: t("summary.connections"), value: workspace.edges.filter((edge) => edge.type === "prerequisite").length },
          { label: t("summary.workload"), value: t("summary.hours", { value: Math.round(minutes / 6) / 10 }) },
          { label: t("summary.signals"), value: warnings, tone: warnings > 0 ? "warn" : "good" },
        ]}
      />
      <CourseStructureMap workspace={workspace} saving={saveDraft.isPending} onEdit={setSelectedNode} onSave={(plan) => save(plan)} />
      <BaseModal isOpen={overlay !== null} onClose={() => setOverlay(null)} size="2xl" title={t(overlay === "changes" ? "tabs.changesCompact" : "tabs.workloadCompact")} icon={overlay === "changes" ? <Activity size={20} /> : <CalendarWeek size={20} />}>
        {overlay === "changes" && <CourseDraftChanges workspace={workspace} onEdit={(node) => { setOverlay(null); setSelectedNode(node); }} />}
        {overlay === "workload" && <CourseWorkloadPlan workspace={workspace} onEdit={(node) => { setOverlay(null); setSelectedNode(node); }} />}
      </BaseModal>

      {selectedNode && (
        <CourseDesignNodeDialog
          key={selectedNode.key}
          node={selectedNode}
          plan={workspace.plan}
          saving={saveDraft.isPending}
          error={error}
          onClose={() => { setSelectedNode(null); setError(null); }}
          onSave={(plan) => save(plan, true)}
        />
      )}
      {confirm === "publish" && (
        <ConfirmDialog title={t("confirm.publishTitle")} description={t("confirm.publishDescription", { count: workspace.changes.length })} confirmLabel={t("actions.publish")} cancelLabel={t("actions.cancel")} onConfirm={() => run("publish")} onCancel={() => setConfirm(null)} />
      )}
      {confirm === "discard" && (
        <ConfirmDialog danger title={t("confirm.discardTitle")} description={t("confirm.discardDescription")} confirmLabel={t("actions.discard")} cancelLabel={t("actions.cancel")} onConfirm={() => run("discard")} onCancel={() => setConfirm(null)} />
      )}
    </>
  );
}
