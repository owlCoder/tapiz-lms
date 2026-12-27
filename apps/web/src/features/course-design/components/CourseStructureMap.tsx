import { useState } from "react";
import type { CourseDesignNode, CourseDesignPlan, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Activity, Book, Button, CalendarWeek, EmptyState, Link2, Panel, Plus, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { NodeChip } from "./NodeChip";
import { PrerequisiteDialog } from "./PrerequisiteDialog";

interface CourseStructureMapProps {
  workspace: CourseDesignWorkspace;
  saving: boolean;
  onEdit: (node: CourseDesignNode) => void;
  onSave: (plan: CourseDesignPlan) => void;
}

/** What is taught in which week, what stands on its own and what must come first. */
export function CourseStructureMap({ workspace, saving, onEdit, onSave }: CourseStructureMapProps) {
  const { t } = useNamespace("courseDesign");
  const [linking, setLinking] = useState(false);
  const weeks = workspace.nodes.filter((node) => node.kind === "syllabus");
  const unassigned = workspace.nodes.filter((node) => node.kind !== "syllabus" && node.weekNumber === null);
  const prerequisites = workspace.edges.filter((edge) => edge.type === "prerequisite");
  const titleOf = (key: string) => workspace.nodes.find((node) => node.key === key)?.title ?? "";

  if (workspace.nodes.length === 0) {
    return <EmptyState size="large" icon={<Book />} title={t("map.emptyTitle")} description={t("map.emptyDescription")} />;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Panel title={t("map.title")} icon={<CalendarWeek size={17} />} count={weeks.length}>
        {weeks.length === 0 ? (
          <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<CalendarWeek />} title={t("map.noWeeks")} description={t("map.noWeeksHint")} />
        ) : (
          <ol>
            {weeks.map((week) => {
              const children = workspace.nodes.filter((node) => node.weekNumber === week.weekNumber && node.kind !== "syllabus");
              return (
                <li key={week.key} className="flex items-start gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ink-300 font-mono text-sm font-bold text-txt-1" title={t("map.week", { value: week.weekNumber })}>{week.weekNumber}</span>
                  <div className="min-w-0 flex-1">
                    <p className="wrap-break-word text-sm font-semibold text-txt-1">{week.title}</p>
                    {children.length === 0
                      ? <p className="text-xs text-signal-400">{t("map.emptyWeek")}</p>
                      : <div className="mt-2 flex flex-wrap gap-1.5">{children.map((node) => <NodeChip key={node.key} node={node} onClick={() => onEdit(node)} />)}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      <div className="min-w-0 space-y-4">
        <Panel title={t("map.independent")} icon={<Activity size={17} />} count={unassigned.length}>
          {unassigned.length === 0 ? (
            <p className="border-t border-(--tapiz-card-border) px-4 py-3 text-sm text-txt-3">{t("map.noIndependent")}</p>
          ) : (
            <div className="flex flex-col items-start gap-1.5 border-t border-(--tapiz-card-border) px-4 py-3">
              {unassigned.map((node) => <NodeChip key={node.key} node={node} onClick={() => onEdit(node)} />)}
            </div>
          )}
        </Panel>

        <Panel
          title={t("map.connectionsTitle")}
          icon={<Link2 size={17} />}
          count={prerequisites.length}
          action={<Button size="sm" variant="secondary" icon={<Plus size={15} />} onClick={() => setLinking(true)}>{t("map.add")}</Button>}
        >
          {prerequisites.length === 0 ? (
            <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Link2 />} title={t("map.noConnections")} description={t("map.addDescription")} />
          ) : (
            <ul>
              {prerequisites.map((edge) => (
                <li key={`${edge.from}-${edge.to}`} className="flex items-center gap-2 border-t border-(--tapiz-card-border) py-2 pl-4 pr-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-txt-1">{titleOf(edge.from)}</p>
                    <p className="truncate text-xs text-txt-3">{t("map.unlocks", { target: titleOf(edge.to) })}</p>
                  </div>
                  <Button size="sm" variant="ghost" iconOnly icon={<Trash size={15} />} title={t("map.remove")} aria-label={`${t("map.remove")}: ${titleOf(edge.from)}`} disabled={saving} onClick={() => onSave({ ...workspace.plan, prerequisites: workspace.plan.prerequisites.filter((item) => !(item.from === edge.from && item.to === edge.to)) })} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {linking && <PrerequisiteDialog workspace={workspace} saving={saving} onClose={() => setLinking(false)} onSave={(plan) => { onSave(plan); setLinking(false); }} />}
    </div>
  );
}
