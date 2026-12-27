import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, Layers, StatusBadge } from "@tapizlabs/ui";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { usePublishedFlashcardSets } from "../hooks/usePublishedFlashcards";
import { PublishedFlashcardSetDetail } from "./PublishedFlashcardSetDetail";

/**
 * The assistant's sets of flashcards. They are made from a question bank (see
 * `PublishFlashcardsPanel`); here they are released to students, retracted or removed.
 */
export function FlashcardSetWorkspace({ subjectId }: { subjectId: number }) {
  const { t } = useTranslation(["flashcards", "knowledge"]);
  const { data: allSets = [], isLoading } = usePublishedFlashcardSets();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const sets = allSets.filter((set) => set.subjectId === subjectId);
  // On a wide screen the first set is open from the start.
  const shown = sets.find((set) => set.id === selectedId) ?? sets[0] ?? null;

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("knowledge:tabs.flashcards")} />

      {isLoading ? <PageLoadingState /> : !shown ? (
        <EmptyState icon={<Layers />} title={t("published.emptyTitle")} description={t("published.emptyDescription")} />
      ) : (
        <ListDetail
          chosen={selectedId !== null}
          list={(
            <SelectList
              items={sets.map((set) => ({
                id: set.id,
                title: set.name,
                meta: t("list.cardCount", { count: set.cardCount }),
                badge: set.publishedAt ? <StatusBadge variant="success" label={t("published.visibleBadge")} /> : undefined,
              }))}
              selectedId={shown.id}
              onSelect={setSelectedId}
              search={{ placeholder: t("published.search"), noMatches: t("published.noMatches") }}
            />
          )}
          detail={<PublishedFlashcardSetDetail key={shown.id} set={shown} onBack={() => setSelectedId(null)} />}
        />
      )}
    </div>
  );
}
