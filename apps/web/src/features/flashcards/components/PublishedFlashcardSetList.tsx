import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import {
  useDeletePublishedFlashcardSet,
  usePublishedFlashcardSets,
  useSetFlashcardSetPublished,
} from "../hooks/usePublishedFlashcards";
import { PublishedFlashcardSetCard } from "./PublishedFlashcardSetCard";
import { PublishedFlashcardSetDetail } from "./PublishedFlashcardSetDetail";

interface PublishedFlashcardSetListProps {
  /** Narrows the list to one subject, matching the surrounding subject tab. */
  subjectId: number;
}

/**
 * The assistant's management view for flashcard sets they published. Sets are created from a
 * question bank (see `PublishFlashcardsPanel`); this is where they get released to students,
 * retracted, or removed.
 */
export function PublishedFlashcardSetList({ subjectId }: PublishedFlashcardSetListProps) {
  const { t } = useTranslation("flashcards");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const { data: allSets = [], isLoading } = usePublishedFlashcardSets();
  const { mutate: setPublished, isPending: isUpdating, variables } = useSetFlashcardSetPublished();
  const { mutate: deleteSet } = useDeletePublishedFlashcardSet();
  const [openSetId, setOpenSetId] = useState<number | null>(null);

  const sets = allSets.filter((set) => set.subjectId === subjectId);
  const openSet = sets.find((set) => set.id === openSetId) ?? null;

  const handleTogglePublished = (setId: number, published: boolean) => {
    setPublished(
      { setId, published },
      {
        onSuccess: () => showToast(published ? t("published.releaseSuccess") : t("published.retractSuccess"), true),
        onError: (e) => showToast(resolveApiError(e, t("published.updateError")), false),
      },
    );
  };

  const handleDelete = (setId: number) => {
    deleteSet(setId, {
      onSuccess: () => {
        setOpenSetId((current) => (current === setId ? null : current));
        showToast(t("published.deleteSuccess"), true);
      },
      onError: (e) => showToast(resolveApiError(e, t("published.deleteError")), false),
    });
  };

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (sets.length === 0) {
    return (
      <TableEmptyState
        glyph="layers"
        message={t("published.emptyTitle")}
        description={t("published.emptyDescription")}
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets.map((set) => (
          <PublishedFlashcardSetCard
            key={set.id}
            set={set}
            isUpdating={isUpdating && variables?.setId === set.id}
            onOpen={() => setOpenSetId(set.id)}
            onTogglePublished={(published) => handleTogglePublished(set.id, published)}
            onDelete={() => handleDelete(set.id)}
          />
        ))}
      </div>

      {openSet && (
        <PublishedFlashcardSetDetail
          key={openSet.id}
          set={openSet}
          onClose={() => setOpenSetId(null)}
        />
      )}
    </>
  );
}
