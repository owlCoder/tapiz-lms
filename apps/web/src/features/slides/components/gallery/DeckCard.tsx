import { ActionMenu, Lock, Ellipsis, type ActionMenuItem } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { timeAgo } from "../../../../utils/date";
import type { DeckNodeDto } from "../../models";
import { DeckPreview } from "./DeckPreview";

interface DeckCardProps {
  deck: DeckNodeDto;
  actions: ActionMenuItem[];
  draggable: boolean;
  onOpen: () => void;
}

export function DeckCard({ deck, actions, draggable, onOpen }: DeckCardProps) {
  const { t } = useTranslation("slides");
  const title = deck.title || t("list.untitled");

  return (
    <li
      draggable={draggable}
      onDragStart={(event) => event.dataTransfer.setData("application/x-deck", String(deck.id))}
      className="flex min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow) transition-colors hover:border-txt-3"
    >
      <button type="button" onClick={onOpen} aria-label={title} className="block w-full cursor-pointer border-b border-(--tapiz-card-border)">
        <DeckPreview deckId={deck.id} updatedAt={deck.updatedAt} />
      </button>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 cursor-pointer text-left">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-txt-1">{title}</span>
            {deck.locked && <Lock size={12} aria-label={t("lock.statusBadge")} className="shrink-0 text-txt-3" />}
          </span>
          <span className="block truncate text-xs text-txt-3">
            {t("list.slideCount", { count: deck.slideCount })} · {deck.permission === "owner" ? timeAgo(deck.updatedAt) : t(deck.permission === "view" ? "access.viewOnly" : "list.sharedWithMe")}
          </span>
        </button>
        {actions.length > 0 && <ActionMenu label={t("gallery.deckActions", { title })} icon={<Ellipsis size={16} />} buttonVariant="ghost" buttonIconOnly items={actions} />}
      </div>
    </li>
  );
}
