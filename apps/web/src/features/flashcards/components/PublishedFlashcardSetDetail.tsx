import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Layers, SidePanel } from "@tapizlabs/ui";
import type { PublishedFlashcardSet } from "@tapizlabs/sdk/flashcards";
import { usePublishedFlashcards } from "../hooks/usePublishedFlashcards";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

interface PublishedFlashcardSetDetailProps {
  set: PublishedFlashcardSet;
  onClose: () => void;
}

/**
 * Read-only review of a published set's cards, so an assistant can check exactly what students
 * will see before releasing it. Cards are a snapshot taken at publish time, so editing happens
 * in the question bank and by publishing again, not here.
 */
export function PublishedFlashcardSetDetail({ set, onClose }: PublishedFlashcardSetDetailProps) {
  const { t } = useTranslation("flashcards");
  const { data: cards = [], isLoading } = usePublishedFlashcards(set.id);

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={set.name}
      subtitle={`${set.subjectName} ${set.subjectAcademicYear}`}
      icon={<Layers size={18} className="text-primary-300" />}
      width="md"
      closeLabel={t("detail.close")}
    >
      {isLoading ? (
        <PageLoadingState />
      ) : cards.length === 0 ? (
        <TableEmptyState size="compact" glyph="layers" message={t("published.noCards")} />
      ) : (
        <ol className="space-y-2">
          {cards.map((card, index) => (
            <li key={card.id} className="rounded-xl border border-border/60 bg-ink-200 p-4">
              <p className="text-2xs font-semibold text-txt-4">
                {t("published.cardIndex", { index: index + 1, total: cards.length })}
              </p>
              <p className="mt-1.5 text-sm font-medium text-txt-1">{card.question}</p>
              <p className="mt-2 text-sm text-txt-3">{card.answer}</p>
            </li>
          ))}
        </ol>
      )}
    </SidePanel>
  );
}
