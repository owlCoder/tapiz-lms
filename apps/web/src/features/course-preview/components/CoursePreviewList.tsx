import { useState } from "react";
import { Book, CheckSquare, ClipboardCheck, EmptyState, Eye, Layers, Panel, Search, StatusBadge, type StatusBadgeVariant } from "@tapizlabs/ui";
import type { CoursePreviewItem, CoursePreviewStatus } from "@tapizlabs/sdk/course-preview";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { dateLocale } from "../../../utils/date";

const KIND_ICONS = { material: Layers, quiz: CheckSquare, activity: ClipboardCheck, syllabus: Book };
const STATUSES: CoursePreviewStatus[] = ["visible", "locked", "scheduled", "expired", "hidden", "mixed"];
const STATUS_VARIANTS: Record<CoursePreviewStatus, StatusBadgeVariant> = { visible: "active", locked: "warning", scheduled: "pending", expired: "inactive", hidden: "default", mixed: "warning" };

interface CoursePreviewListProps {
  items: CoursePreviewItem[];
  /** Whose view this is, in words. */
  context: string;
}

export function CoursePreviewList({ items, context }: CoursePreviewListProps) {
  const { t } = useNamespace("coursePreview");
  const [status, setStatus] = useState<CoursePreviewStatus | null>(null);
  const present = STATUSES.filter((value) => items.some((item) => item.status === value));
  const active = status && present.includes(status) ? status : null;
  const shown = active ? items.filter((item) => item.status === active) : items;
  const date = (value: string) => new Date(value).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" });

  return (
    <Panel title={t("results.title")} icon={<Eye size={17} />} count={items.length}>
      <p className="border-t border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-4 py-2 text-xs font-semibold text-txt-2">{context}</p>
      {present.length > 1 && (
        <div className="flex flex-wrap gap-1.5 border-t border-(--tapiz-card-border) px-4 py-3">
          {present.map((value) => (
            <FilterChip
              key={value}
              icon={<Eye size={13} />}
              label={`${t(`status.${value}`)} ${items.filter((item) => item.status === value).length}`}
              active={active === value}
              onClick={() => setStatus(active === value ? null : value)}
            />
          ))}
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Search />} title={t("empty.noContent")} description={t("empty.noContentHint")} />
      ) : (
        <ul>
          {shown.map((entry) => {
            const Icon = KIND_ICONS[entry.kind];
            const window = [
              entry.availableFrom ? t("results.from", { date: date(entry.availableFrom) }) : null,
              entry.availableUntil ? t("results.until", { date: date(entry.availableUntil) }) : null,
            ].filter(Boolean).join(" · ");
            return (
              <li key={`${entry.kind}-${entry.id}`} className="flex items-start gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ink-300 text-txt-1" title={t(`kind.${entry.kind}`)}><Icon size={17} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="min-w-0 wrap-break-word text-sm font-semibold text-txt-1">{entry.title}</p>
                    <StatusBadge variant={STATUS_VARIANTS[entry.status]} label={t(`status.${entry.status}`)} />
                  </div>
                  <p className="text-xs text-txt-3">{t(`kind.${entry.kind}`)} · {t(`reason.${entry.reason}`, { count: entry.affectedStudentCount })}</p>
                  {window && <p className="text-xs text-txt-3">{window}</p>}
                  {entry.kind === "syllabus" && entry.linkedVisibleCount != null && (
                    <p className="text-xs text-txt-3">{t("results.linkedMaterials", { visible: entry.linkedVisibleCount, hidden: entry.linkedHiddenCount ?? 0 })}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
