import { useState } from "react";
import { Button, ConfirmDialog, EmptyState, InfoBanner, Layers, Plus, Search, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { matchesQuery } from "../../../utils/search";
import { CollectionViewerDialog } from "../../content-library";
import {
  FlashcardSetDetail, FlashcardSetForm, FlashcardStudyMode,
  useCreateFlashcardSet, useDeleteFlashcardSet, useStudentPublishedFlashcards,
} from "../../flashcards";
import { useLearningItems } from "../hooks/useLearningItems";
import type { LearningItem } from "../models";
import { LearningRow } from "./LearningRow";

/** One list of everything a student can study from; a row opens it. */
export function StudentLearning() {
  const { t } = useNamespace(["flashcards", "contentLibrary"]);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const { items, taxonomies, isLoading, failed } = useLearningItems();
  const create = useCreateFlashcardSet();
  const remove = useDeleteFlashcardSet();
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LearningItem | null>(null);

  const item = items.find((entry) => entry.key === opened) ?? null;
  const published = useStudentPublishedFlashcards(item?.kind === "teacher" ? item.set.id : null);
  const needle = search.trim();
  const shown = needle ? items.filter((entry) => matchesQuery(needle, entry.title)) : items;
  const newSet = () => setCreating(true);

  const confirmDelete = () => {
    if (deleting?.kind !== "own") return;
    remove.mutate(deleting.set.id, {
      onSuccess: () => showToast(t("flashcards:list.deleteSuccess"), true),
      onError: (error) => showToast(resolveApiError(error, t("flashcards:list.deleteError")), false),
      onSettled: () => setDeleting(null),
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <ScreenTitle title={t("flashcards:learning.title")}>
        <Button variant="primary" icon={<Plus size={16} />} onClick={newSet}>{t("flashcards:page.create")}</Button>
      </ScreenTitle>
      {failed && <InfoBanner variant="warn" text={t("flashcards:learning.loadError")} />}
      <ListSearchInput value={search} onChange={setSearch} placeholder={t("flashcards:learning.search")} />

      {/* The list scrolls, so the search stays at hand. */}
      <section data-help="list" className="max-h-[calc(100dvh-18rem)] overflow-y-auto overscroll-contain rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
        {isLoading ? <PageLoadingState /> : shown.length === 0 ? (
          <EmptyState
            size="compact"
            surface={false}
            icon={needle ? <Search /> : <Layers />}
            title={t(needle ? "flashcards:learning.noMatch" : "flashcards:list.emptyTitle")}
            description={t(needle ? "flashcards:learning.noMatchBody" : "flashcards:learning.emptyBody")}
            action={needle ? undefined : <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={newSet}>{t("flashcards:list.emptyAction")}</Button>}
          />
        ) : (
          <ul>
            {shown.map((entry) => (
              <LearningRow key={entry.key} item={entry} onOpen={() => setOpened(entry.key)} onDelete={entry.kind === "own" ? () => setDeleting(entry) : undefined} />
            ))}
          </ul>
        )}
      </section>

      <FlashcardSetForm
        isOpen={creating}
        onClose={() => { setCreating(false); setFormError(null); }}
        onSubmit={(values) => {
          setFormError(null);
          create.mutate(values, {
            onSuccess: () => setCreating(false),
            onError: (error) => setFormError(resolveApiError(error, t("flashcards:form.error"))),
          });
        }}
        isSubmitting={create.isPending}
        error={formError}
      />
      <FlashcardSetDetail set={item?.kind === "own" ? item.set : null} onClose={() => setOpened(null)} />
      {item?.kind === "teacher" && published.data && published.data.length > 0 && (
        <FlashcardStudyMode cards={published.data} title={item.title} onClose={() => setOpened(null)} />
      )}
      {item?.kind === "collection" && (
        <CollectionViewerDialog collection={item.collection} taxonomies={taxonomies} onClose={() => setOpened(null)} />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("flashcards:list.deleteTitle", { name: deleting.title })}
          description={t("flashcards:list.deleteDescription")}
          confirmLabel={t("flashcards:list.deleteConfirm")}
          danger
          icon={<Trash size={16} />}
          loading={remove.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
