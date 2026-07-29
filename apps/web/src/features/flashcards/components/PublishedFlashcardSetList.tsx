import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Layers, Skeleton } from "@tapizlabs/ui";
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
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-44 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-hi py-12 text-center">
        <Layers aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-primary-300 opacity-40" />
        <p className="text-sm font-medium text-txt-2">{t("published.emptyTitle")}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-txt-4">{t("published.emptyDescription")}</p>
      </div>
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
