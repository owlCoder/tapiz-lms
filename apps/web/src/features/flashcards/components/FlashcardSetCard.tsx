import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Button, ConfirmDialog, Layers, Trash } from "@tapizlabs/ui";
import type { FlashcardSet } from "@tapizlabs/sdk/flashcards";

interface FlashcardSetCardProps {
  set: FlashcardSet;
  onOpen: () => void;
  onDelete: () => void;
}

export function FlashcardSetCard({ set, onOpen, onDelete }: FlashcardSetCardProps) {
  const { t } = useTranslation("flashcards");
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <article
      className="tapiz-card tapiz-card-interactive relative isolate flex min-h-40 flex-col gap-3 overflow-hidden p-5"
      style={{ animation: "var(--animate-fade-in-up)" }}
    >
      <div className="relative flex items-start gap-3">
        <div className="tapiz-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
          <Layers size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-txt-1">{set.name}</p>
          <p className="truncate text-xs text-txt-3">
            {set.subjectName} {set.subjectAcademicYear}
          </p>
        </div>
        {/* Trash, not X: this deletes the set permanently rather than dismissing the card. */}
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="shrink-0 text-warn"
          icon={<Trash size={14} />}
          onClick={() => setConfirmDelete(true)}
          title={t("list.delete")}
          aria-label={t("list.delete")}
        />
      </div>

      <p className="relative text-xs text-txt-4">{t("list.cardCount", { count: set.cardCount })}</p>

      <div className="relative mt-auto flex items-center border-t border-border/50 pt-3">
        <Button variant="primary" size="sm" icon={<ArrowRight size={13} />} onClick={onOpen}>{t("list.open")}</Button>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("list.deleteTitle", { name: set.name })}
          description={t("list.deleteDescription")}
          confirmLabel={t("list.deleteConfirm")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => { onDelete(); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </article>
  );
}
