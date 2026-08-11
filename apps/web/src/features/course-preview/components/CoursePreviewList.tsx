import { useState } from "react";
import { Book, CheckSquare, ClipboardCheck, EmptyState, Eye, Layers, Search, StatusBadge, type StatusBadgeVariant } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CoursePreviewItem, CoursePreviewStatus } from "@tapizlabs/sdk/course-preview";

const STATUS_VARIANTS: Record<CoursePreviewStatus, StatusBadgeVariant> = { visible: "active", locked: "warning", scheduled: "pending", expired: "inactive", hidden: "danger", mixed: "info" };
const STATUS_COLOR: Record<CoursePreviewStatus, string> = { visible: "var(--color-good)", locked: "var(--color-warn)", scheduled: "var(--color-primary-300)", expired: "var(--color-txt-4)", hidden: "var(--color-danger-300)", mixed: "var(--color-signal-400)" };

function ItemIcon({ kind }: { kind: CoursePreviewItem["kind"] }) {
  if (kind === "material") return <Layers size={18} />;
  if (kind === "quiz") return <CheckSquare size={18} />;
  if (kind === "activity") return <ClipboardCheck size={18} />;
  return <Book size={18} />;
}

export function CoursePreviewList({ items }: { items: CoursePreviewItem[] }) {
  const { t, i18n } = useTranslation("coursePreview");
  const [filter, setFilter] = useState<"all" | CoursePreviewItem["kind"]>("all");
  const visibleItems = filter === "all" ? items : items.filter((entry) => entry.kind === filter);
  const formatDate = (value: string | null) => value ? new Date(value).toLocaleString(i18n.language) : null;
  const filters: Array<"all" | CoursePreviewItem["kind"]> = ["all", "material", "quiz", "activity", "syllabus"];

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div className="border-b border-border/60 px-5 py-5 sm:px-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary-300/10 text-primary-300"><Eye size={18} /></span><div><h2 className="text-sm font-semibold text-txt-1">{t("results.title")}</h2><p className="mt-1 text-xs text-txt-4">{t("results.description")}</p></div></div><div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-ink-100 p-1">{filters.map((kind) => <button key={kind} type="button" onClick={() => setFilter(kind)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-2xs font-semibold transition ${filter === kind ? "bg-ink-200 text-primary-300 shadow-sm" : "text-txt-4 hover:text-txt-2"}`}>{kind === "all" ? t("filter.all") : t(`kind.${kind}`)} <span className="ml-1 opacity-60">{kind === "all" ? items.length : items.filter((item) => item.kind === kind).length}</span></button>)}</div></div></div>
      {visibleItems.length === 0 ? (
        <EmptyState
          glyph="search"
          size="compact"
          icon={items.length === 0 ? <Book size={22} /> : <Search size={22} />}
          message={t(items.length === 0 ? "empty.noContent" : "empty.noFilteredContent")}
        />
      ) : (
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((entry, index) => (
          <article key={`${entry.kind}-${entry.id}`} className="group relative overflow-hidden rounded-xl border border-border/50 bg-ink-100/45 p-4 transition duration-250 hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-md animate-fade-in-up" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
            <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: STATUS_COLOR[entry.status] }} />
            <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink-300 text-primary-300 transition-transform group-hover:scale-105"><ItemIcon kind={entry.kind} /></div><div className="min-w-0"><span className="text-3xs font-semibold uppercase tracking-widest text-txt-4">{t(`kind.${entry.kind}`)}</span><h3 className="mt-1 line-clamp-2 text-sm font-semibold text-txt-1">{entry.title}</h3></div></div><StatusBadge variant={STATUS_VARIANTS[entry.status]} label={t(`status.${entry.status}`)} /></div>
            <p className="mt-4 min-h-8 text-xs leading-relaxed text-txt-4">{t(`reason.${entry.reason}`, { count: entry.affectedStudentCount })}</p>
            {(entry.availableFrom || entry.availableUntil) ? <div className="mt-4 rounded-lg bg-ink-200/75 px-3 py-2 text-2xs text-txt-4">{entry.availableFrom ? t("results.from", { date: formatDate(entry.availableFrom) }) : null}{entry.availableFrom && entry.availableUntil ? " · " : null}{entry.availableUntil ? t("results.until", { date: formatDate(entry.availableUntil) }) : null}</div> : null}
            {entry.kind === "syllabus" && entry.linkedVisibleCount != null ? <div className="mt-4"><div className="mb-1.5 flex justify-between text-2xs text-txt-4"><span>{t("results.linkedMaterials", { visible: entry.linkedVisibleCount, hidden: entry.linkedHiddenCount ?? 0 })}</span><span>{entry.linkedVisibleCount}/{entry.linkedVisibleCount + (entry.linkedHiddenCount ?? 0)}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-ink-300"><span className="block h-full rounded-full bg-good" style={{ width: `${entry.linkedVisibleCount + (entry.linkedHiddenCount ?? 0) === 0 ? 0 : entry.linkedVisibleCount / (entry.linkedVisibleCount + (entry.linkedHiddenCount ?? 0)) * 100}%` }} /></div></div> : null}
          </article>
          ))}
        </div>
      )}
    </section>
  );
}
