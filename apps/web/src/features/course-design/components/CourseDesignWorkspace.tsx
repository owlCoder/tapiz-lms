import { useState } from "react";
import type { CourseDesignNode, CourseDesignPlan } from "@tapizlabs/sdk/course-design";
import { Activity, CalendarWeek, FormError, Grid, InfoBanner, SegmentedTabs, StatusBadge, Surface } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useCourseDesign } from "../hooks/useCourseDesign";
import { CourseDesignSummary } from "./CourseDesignSummary";
import { CourseStructureMap } from "./CourseStructureMap";
import { CourseDraftChanges } from "./CourseDraftChanges";
import { CourseWorkloadPlan } from "./CourseWorkloadPlan";
import { CourseDesignNodePanel } from "./CourseDesignNodePanel";

export function CourseDesignWorkspace({ subjectId }: { subjectId: number }) {
  const { t } = useTranslation("courseDesign");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const { query, saveDraft, discardDraft, publish } = useCourseDesign(subjectId);
  const [tab, setTab] = useState("map");
  const [selectedNode, setSelectedNode] = useState<CourseDesignNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (query.isLoading) return <PageLoadingState />;
  if (query.isError || !query.data) return <FormError message={t("errors.load")} />;
  const workspace = query.data;
  const save = (plan: CourseDesignPlan, close = false) => {
    setError(null);
    saveDraft.mutate({ version: workspace.version, plan }, {
      onSuccess: () => { if (close) setSelectedNode(null); showToast(t("messages.saved"), true); },
      onError: (cause) => setError(resolveApiError(cause, t("errors.save"))),
    });
  };
  return <div className="space-y-5">
    <CourseDesignSummary workspace={workspace} />
    {workspace.hasDraft && <InfoBanner text={t("workspace.draftBanner", { count: workspace.changes.length })} />}
    <div className="space-y-3">
      <Surface radius="xl" padding="sm" className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <SegmentedTabs className="w-full" buttonClassName="min-w-0 flex-1 justify-center px-2.5 py-2.5 sm:px-4" activeId={tab} onChange={setTab} items={[{ id: "map", label: <ResponsiveLabel compact={t("tabs.mapCompact")} full={t("tabs.map")} />, icon: <Grid size={16} /> }, { id: "changes", label: <ResponsiveLabel compact={t("tabs.changesCompact")} full={t("tabs.changes")} />, icon: <Activity size={16} />, badge: workspace.changes.length || undefined }, { id: "workload", label: <ResponsiveLabel compact={t("tabs.workloadCompact")} full={t("tabs.workload")} />, icon: <CalendarWeek size={16} /> }]} />
        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-1 pt-2 lg:min-w-40 lg:justify-end lg:border-l lg:border-t-0 lg:px-3 lg:pt-0">
          <span className="text-xs font-medium text-txt-4">{t("workspace.version", { value: workspace.version })}</span>
          <StatusBadge variant={workspace.hasDraft ? "pending" : "success"} label={workspace.hasDraft ? t("status.draft") : t("status.published")} />
        </div>
      </Surface>
      <div key={tab} className="animate-fade-in">
        {tab === "map" && <CourseStructureMap workspace={workspace} saving={saveDraft.isPending} onEdit={setSelectedNode} onSave={(plan) => save(plan)} />}
        {tab === "changes" && <CourseDraftChanges workspace={workspace} publishing={publish.isPending} discarding={discardDraft.isPending} onEdit={setSelectedNode} onPublish={() => publish.mutate(undefined, { onSuccess: () => showToast(t("messages.published"), true), onError: (cause) => showToast(resolveApiError(cause, t("errors.publish")), false) })} onDiscard={() => discardDraft.mutate(undefined, { onSuccess: () => showToast(t("messages.discarded"), true), onError: (cause) => showToast(resolveApiError(cause, t("errors.discard")), false) })} />}
        {tab === "workload" && <CourseWorkloadPlan workspace={workspace} onEdit={setSelectedNode} />}
      </div>
    </div>
    <CourseDesignNodePanel node={selectedNode} plan={workspace.plan} saving={saveDraft.isPending} error={error} onClose={() => { setSelectedNode(null); setError(null); }} onSave={(plan) => save(plan, true)} />
  </div>;
}

function ResponsiveLabel({ compact, full }: { compact: string; full: string }) {
  return <><span className="sm:hidden">{compact}</span><span className="hidden sm:inline">{full}</span></>;
}
