import { ActionMenu, ChevronRight, Ellipsis, Folder, Layers, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { LearningItem } from "../models";

interface LearningRowProps {
  item: LearningItem;
  onOpen: () => void;
  /** Only the student's own sets can be deleted. */
  onDelete?: () => void;
}

const TILE: Record<LearningItem["kind"], string> = {
  own: "bg-(--tapiz-selected) text-(--tapiz-selected-fg)",
  teacher: "bg-(--color-tint-lavender) text-cat-violet",
  collection: "bg-(--tapiz-bg-surface-muted) text-txt-2",
};

/** One thing to study, with what it is and how large it is. */
export function LearningRow({ item, onOpen, onDelete }: LearningRowProps) {
  const { t } = useNamespace(["flashcards", "contentLibrary"]);
  const detail = item.kind === "collection"
    ? [t("flashcards:learning.collection"), t("flashcards:learning.items", { count: item.collection.references.length })]
    : [
      t(item.kind === "own" ? "flashcards:learning.own" : "flashcards:learning.teacher"),
      t("flashcards:list.cardCount", { count: item.set.cardCount }),
      item.set.subjectName,
    ];

  return (
    <li className="flex items-center gap-1 border-t border-(--tapiz-card-border) pr-2 first:border-t-0">
      <button type="button" onClick={onOpen} className="flex min-h-18 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-3 text-left hover:bg-(--tapiz-hover) sm:px-4">
        <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl ${TILE[item.kind]}`}>
          {item.kind === "collection" ? <Folder size={20} /> : <Layers size={20} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm-plus font-semibold text-txt-1">{item.title}</span>
          <span className="block truncate text-xs text-txt-3">{detail.join(" · ")}</span>
        </span>
        {!onDelete && <ChevronRight size={16} aria-hidden className="shrink-0 text-txt-4" />}
      </button>
      {onDelete && (
        <ActionMenu
          buttonIconOnly
          buttonVariant="ghost"
          icon={<Ellipsis size={16} />}
          label={`${t("flashcards:list.delete")}: ${item.title}`}
          items={[{ key: "delete", label: t("flashcards:list.delete"), icon: <Trash size={15} />, danger: true, onSelect: onDelete }]}
        />
      )}
    </li>
  );
}
