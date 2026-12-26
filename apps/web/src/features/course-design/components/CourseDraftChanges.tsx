import { useState } from "react";
import type { CourseDesignNode, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Button, Check, ConfirmDialog, Edit, InfoBanner, RotateCcw, SectionCard, StatusBadge, Surface, WarningTriangle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { dateLocale } from "../../../utils/date";

interface Props { workspace: CourseDesignWorkspace; publishing: boolean; discarding: boolean; onEdit: (node: CourseDesignNode) => void; onPublish: () => void; onDiscard: () => void }

export function CourseDraftChanges({ workspace, publishing, discarding, onEdit, onPublish, onDiscard }: Props) {
  const { t } = useTranslation("courseDesign");
  const [confirm, setConfirm] = useState<"publish" | "discard" | null>(null);
  const critical = workspace.diagnostics.filter((item) => item.severity === "critical");
  return (
    <div className="space-y-5">
      <InfoBanner text={workspace.hasDraft ? t("changes.draftInfo") : t("changes.publishedInfo")} />
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <SectionCard title={t("changes.title")} description={t("changes.description")} action={<StatusBadge variant={workspace.hasDraft ? "pending" : "success"} label={workspace.hasDraft ? t("status.draft") : t("status.published")} />}>
          {workspace.changes.length === 0 ? <div className="py-10 text-center"><Check size={32} className="mx-auto text-good" /><h3 className="mt-3 text-base font-semibold text-txt-1">{t("changes.emptyTitle")}</h3><p className="mt-1 text-sm text-txt-3">{t("changes.emptyDescription")}</p></div> : <div className="space-y-3">{workspace.changes.map((change) => {
            const node = workspace.nodes.find((entry) => entry.key === change.nodeKey)!;
            return <Surface key={change.nodeKey} variant="muted" radius="lg" padding="md" className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center"><div><div className="flex items-center gap-2"><h3 className="font-semibold text-txt-1">{change.title}</h3><StatusBadge variant="info" label={t(`kinds.${change.kind}`)} /></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><Diff label={t("changes.availableFrom")} before={node.current.availableFrom} after={node.planned.availableFrom} locale={dateLocale()} /><Diff label={t("changes.availableUntil")} before={node.current.availableUntil} after={node.planned.availableUntil} locale={dateLocale()} /><Diff label={t("changes.estimatedMinutes")} before={String(node.currentEstimatedMinutes)} after={String(node.plannedEstimatedMinutes)} /></div></div><Button variant="secondary" size="sm" icon={<Edit size={15} />} onClick={() => onEdit(node)}>{t("actions.edit")}</Button></Surface>;
          })}</div>}
        </SectionCard>
        <div className="space-y-5">
          <SectionCard title={t("changes.readinessTitle")} description={t("changes.readinessDescription")}>
            <div className="space-y-2">{workspace.diagnostics.length === 0 ? <p className="flex items-center gap-2 text-sm text-good"><Check size={16} />{t("changes.ready")}</p> : workspace.diagnostics.slice(0, 6).map((item, index) => <div key={`${item.code}-${index}`} className="flex items-start gap-2 text-sm"><WarningTriangle size={16} className={item.severity === "critical" ? "mt-0.5 shrink-0 text-warn" : "mt-0.5 shrink-0 text-warning"} /><span className="text-txt-2">{t(`diagnostics.${item.code}`, { value: item.value })}</span></div>)}</div>
          </SectionCard>
          {workspace.hasDraft && <Surface radius="xl" padding="md" className="space-y-3"><Button fullWidth icon={<Check size={16} />} loading={publishing} disabled={critical.length > 0} onClick={() => setConfirm("publish")}>{t("actions.publish")}</Button><Button fullWidth variant="outline-danger" icon={<RotateCcw size={16} />} loading={discarding} onClick={() => setConfirm("discard")}>{t("actions.discard")}</Button></Surface>}
        </div>
      </div>
      <ConfirmDialog open={confirm === "publish"} title={t("confirm.publishTitle")} description={t("confirm.publishDescription", { count: workspace.changes.length })} confirmLabel={t("actions.publish")} cancelLabel={t("actions.cancel")} onConfirm={() => { setConfirm(null); onPublish(); }} onCancel={() => setConfirm(null)} />
      <ConfirmDialog danger open={confirm === "discard"} title={t("confirm.discardTitle")} description={t("confirm.discardDescription")} confirmLabel={t("actions.discard")} cancelLabel={t("actions.cancel")} onConfirm={() => { setConfirm(null); onDiscard(); }} onCancel={() => setConfirm(null)} />
    </div>
  );
}

function Diff({ label, before, after, locale }: { label: string; before: string | null; after: string | null; locale?: string }) {
  const render = (value: string | null) => value === null ? "–" : locale && value.includes("T") ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : value;
  const changed = before !== after;
  return <div><p className="text-xs font-semibold text-txt-4">{label}</p><div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span className={changed ? "text-txt-4 line-through" : "text-txt-2"}>{render(before)}</span>{changed && <><span className="text-primary-300">→</span><span className="font-semibold text-txt-1">{render(after)}</span></>}</div></div>;
}
