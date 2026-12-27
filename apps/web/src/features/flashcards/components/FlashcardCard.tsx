import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, Edit, Trash } from "@tapizlabs/ui";
import type { Flashcard } from "@tapizlabs/sdk/flashcards";
import { FlashcardInlineForm } from "./FlashcardInlineForm";

interface FlashcardCardProps {
  card: Flashcard;
  index: number;
  onUpdate: (values: { question: string; answer: string }) => void;
  onDelete: () => void;
  isSaving: boolean;
}

export function FlashcardCard({ card, index, onUpdate, onDelete, isSaving }: FlashcardCardProps) {
  const { t } = useTranslation("flashcards");
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isEditing) {
    return (
      <FlashcardInlineForm
        initialQuestion={card.question}
        initialAnswer={card.answer}
        isSubmitting={isSaving}
        onCancel={() => setIsEditing(false)}
        onSubmit={(values) => {
          onUpdate(values);
          setIsEditing(false);
        }}
      />
    );
  }

  return (
    <div className="rounded-xl border border-(--tapiz-card-border) px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className="mb-1 inline-block rounded-lg border border-border-hi bg-ink-300 px-1.5 py-0.5 text-2xs text-txt-4">
            #{index + 1}
          </span>
          <p className="text-sm font-medium text-txt-1">{card.question}</p>
          <p className="mt-1 text-sm text-txt-3">{card.answer}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button size="sm" variant="ghost" icon={<Edit size={14} />} onClick={() => setIsEditing(true)} title={t("detail.edit")} aria-label={t("detail.edit")} />
          <Button size="sm" variant="ghost" icon={<Trash size={14} />} onClick={() => setConfirmDelete(true)} title={t("detail.deleteCard")} aria-label={t("detail.deleteCard")} />
        </div>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("detail.deleteCard")}
          description={card.question}
          confirmLabel={t("detail.deleteCard")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => { onDelete(); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
