import type { CourseDesignNode } from "@tapizlabs/sdk/course-design";
import { Activity, Book, CheckSquare, FileText } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

const ICONS = { material: FileText, quiz: CheckSquare, activity: Activity, syllabus: Book };

/** One piece of content; pressing it changes its dates and estimate. */
export function NodeChip({ node, onClick }: { node: CourseDesignNode; onClick: () => void }) {
  const { t } = useNamespace("courseDesign");
  const Icon = ICONS[node.kind];
  return (
    <button type="button" onClick={onClick} title={`${t(`kinds.${node.kind}`)}: ${node.title}`} className="inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-ink-200 px-2.5 text-left text-xs font-semibold text-txt-1 hover:bg-ink-300">
      <Icon size={14} className="shrink-0 text-txt-3" />
      <span className="truncate">{node.title}</span>
      <span className="shrink-0 font-mono text-txt-3">{t("map.minutes", { value: node.plannedEstimatedMinutes })}</span>
      {node.changed && <span className="size-2 shrink-0 rounded-full bg-warning" title={t("status.changed")} />}
    </button>
  );
}
