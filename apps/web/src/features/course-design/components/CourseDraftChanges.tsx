import type { CourseDesignNode, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Activity, Button, Check, CheckSquare, Edit, EmptyState, Panel, WarningTriangle } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ChangeValue } from "./ChangeValue";

interface CourseDraftChangesProps {
  workspace: CourseDesignWorkspace;
  onEdit: (node: CourseDesignNode) => void;
}

/** What publishing would change, and what still stands in its way. */
export function CourseDraftChanges({ workspace, onEdit }: CourseDraftChangesProps) {
  const { t } = useNamespace("courseDesign");

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Panel title={t("changes.title")} icon={<Activity size={17} />} count={workspace.changes.length}>
        {workspace.changes.length === 0 ? (
          <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Check />} title={t("changes.emptyTitle")} description={t("changes.emptyDescription")} />
        ) : (
          <ul>
            {workspace.changes.map((change) => {
              const node = workspace.nodes.find((entry) => entry.key === change.nodeKey);
              if (!node) return null;
              return (
                <li key={change.nodeKey} className="border-t border-(--tapiz-card-border) px-4 py-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="wrap-break-word text-sm font-semibold text-txt-1">{change.title}</p>
                      <p className="text-xs text-txt-3">{t(`kinds.${change.kind}`)}</p>
                    </div>
                    <Button size="sm" variant="ghost" icon={<Edit size={15} />} onClick={() => onEdit(node)}>{t("actions.edit")}</Button>
                  </div>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-3">
                    <ChangeValue label={t("changes.availableFrom")} before={node.current.availableFrom} after={node.planned.availableFrom} date />
                    <ChangeValue label={t("changes.availableUntil")} before={node.current.availableUntil} after={node.planned.availableUntil} date />
                    <ChangeValue label={t("changes.estimatedMinutes")} before={String(node.currentEstimatedMinutes)} after={String(node.plannedEstimatedMinutes)} />
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title={t("changes.readinessTitle")} icon={<CheckSquare size={17} />}>
        {workspace.diagnostics.length === 0 ? (
          <p className="flex items-center gap-2 border-t border-(--tapiz-card-border) px-4 py-3 text-sm text-good"><Check size={16} />{t("changes.ready")}</p>
        ) : (
          <ul>
            {workspace.diagnostics.map((item, index) => (
              <li key={`${item.code}-${index}`} className="flex items-start gap-2 border-t border-(--tapiz-card-border) px-4 py-2.5 text-sm text-txt-2">
                <WarningTriangle size={16} className={`mt-0.5 shrink-0 ${item.severity === "critical" ? "text-warn" : "text-warning"}`} />
                <span>{t(`diagnostics.${item.code}`, { value: item.value })}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
