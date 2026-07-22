import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Button, EmptyState, Layers, Plus, Skeleton, X } from "@tapizlabs/ui";
import type { FlashcardSet } from "@tapizlabs/sdk/flashcards";
import { SidePanel } from "@tapizlabs/ui";
import {
  useAddFlashcard,
  useDeleteFlashcard,
  useFlashcards,
  useUpdateFlashcard,
} from "../hooks/useFlashcards";
import { FlashcardCard } from "./FlashcardCard";
import { FlashcardInlineForm } from "./FlashcardInlineForm";
import { ShareLinkSection } from "./ShareLinkSection";
import { FlashcardStudyMode } from "./FlashcardStudyMode";

interface FlashcardSetDetailProps {
  set: FlashcardSet | null;
  onClose: () => void;
}

export function FlashcardSetDetail({ set, onClose }: FlashcardSetDetailProps) {
  const { t } = useTranslation("flashcards");
  const { data: cards = [], isLoading } = useFlashcards(set ? set.id : null);
  const { mutate: addCard, isPending: isAdding } = useAddFlashcard(set?.id ?? 0);
  const { mutate: updateCard, isPending: isUpdating } = useUpdateFlashcard(set?.id ?? 0);
  const { mutate: deleteCard } = useDeleteFlashcard(set?.id ?? 0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showStudyMode, setShowStudyMode] = useState(false);

  if (!set) return null;

  return (
    <>
      <SidePanel
        isOpen={!!set}
        onClose={onClose}
        title={set.name}
        subtitle={set.subjectName}
        icon={<Layers size={18} className="text-primary-300" />}
        width="md"
        closeLabel={t("detail.close")}
        footer={
          <div className="flex gap-2">
            <Button
              type="button"
              variant="primary"
              className="w-1/2"
              icon={<BookOpen size={14} />}
              disabled={cards.length === 0}
              onClick={() => setShowStudyMode(true)}
            >
              {t("detail.studyMode")}
            </Button>
            <Button type="button" variant="secondary" className="w-1/2" icon={<X size={14} />} onClick={onClose}>
              {t("detail.close")}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <ShareLinkSection setId={set.id} />

          <div
            className="grid transition-[grid-template-rows] duration-300 ease-out"
            style={{ gridTemplateRows: showAddForm ? "0fr" : "1fr" }}
          >
            <div className="overflow-hidden">
              <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={() => setShowAddForm(true)}>
                {t("detail.addCard")}
              </Button>
            </div>
          </div>

          <div
            className="grid transition-[grid-template-rows] duration-300 ease-out"
            style={{ gridTemplateRows: showAddForm ? "1fr" : "0fr" }}
          >
            <div className="overflow-hidden">
              <FlashcardInlineForm
                isSubmitting={isAdding}
                onCancel={() => setShowAddForm(false)}
                onSubmit={(values) => {
                  addCard(values);
                  setShowAddForm(false);
                }}
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : cards.length === 0 ? (
            <EmptyState icon={<Layers size={22} />} message={t("detail.empty")} />
          ) : (
            <div className="space-y-2">
              {cards.map((card, i) => (
                <FlashcardCard
                  key={card.id}
                  card={card}
                  index={i}
                  isSaving={isUpdating}
                  onUpdate={(values) => updateCard({ cardId: card.id, payload: values })}
                  onDelete={() => deleteCard(card.id)}
                />
              ))}
            </div>
          )}
        </div>
      </SidePanel>

      {showStudyMode && (
        <FlashcardStudyMode cards={cards} title={set.name} onClose={() => setShowStudyMode(false)} />
      )}
    </>
  );
}
