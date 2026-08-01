import { useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useNamespace } from "../../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, Layers, Plus } from "@tapizlabs/ui";
import { SubjectPicker } from "../../../shared/components/shared/SubjectPicker";
import {
  FlashcardSetCard,
  FlashcardSetDetail,
  FlashcardSetEmptyState,
  FlashcardSetForm,
  PublishedSetsForStudent,
  useCreateFlashcardSet,
  useDeleteFlashcardSet,
  useFlashcardSets,
} from "../../../features/flashcards";
import { useEnrolledSubjects } from "../../../features/subjects";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";

export default function FlashcardsPage() {
  const { t } = useNamespace("flashcards");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const { data: sets = [], isLoading } = useFlashcardSets();
  const { mutate: createSet, isPending: isCreating } = useCreateFlashcardSet();
  const { mutate: deleteSet } = useDeleteFlashcardSet();
  const { data: subjects = [], isLoading: subjectsLoading } = useEnrolledSubjects();
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [openSetId, setOpenSetId] = useState<number | null>(null);
  // Drives the "Od vaših asistenata" section below; the picker itself sits in the PageHeader.
  // Null until the student picks one, then resolved against the first enrolled subject the same
  // way the assistant subject pages do it.
  const [publishedSubjectId, setPublishedSubjectId] = useState<number | null>(null);
  const resolvedSubjectId = publishedSubjectId ?? subjects[0]?.id ?? null;

  const openSet = sets.find((s) => s.id === openSetId) ?? null;

  const handleCreate = (values: { name: string; subjectId: number }) => {
    setFormError(null);
    createSet(values, {
      onSuccess: () => setShowForm(false),
      onError: (e) => setFormError(resolveApiError(e, t("form.error"))),
    });
  };

  const handleDelete = (setId: number) => {
    deleteSet(setId, {
      onSuccess: () => showToast(t("list.deleteSuccess"), true),
      onError: (e) => showToast(resolveApiError(e, t("list.deleteError")), false),
    });
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        icon={<Layers size={18} />}
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        action={
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowForm(true)}>
            {t("page.create")}
          </Button>
        }
        aside={
          subjects.length > 0 ? (
            <SubjectPicker
              subjects={subjects}
              selectedId={resolvedSubjectId}
              onSelect={setPublishedSubjectId}
            />
          ) : null
        }
      />

      {isLoading || subjectsLoading ? (
        <PageLoadingState />
      ) : (
        <>
          {sets.length === 0 ? (
            <FlashcardSetEmptyState onCreate={() => setShowForm(true)} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sets.map((set) => (
                <FlashcardSetCard
                  key={set.id}
                  set={set}
                  onOpen={() => setOpenSetId(set.id)}
                  onDelete={() => handleDelete(set.id)}
                />
              ))}
            </div>
          )}

          {/* Sets curated by teaching staff, kept below the student's own so the primary action
              on this page stays "create my own set". */}
          <PublishedSetsForStudent subjectId={resolvedSubjectId} />
        </>
      )}

      <FlashcardSetForm
        isOpen={showForm}
        onClose={() => { setShowForm(false); setFormError(null); }}
        onSubmit={handleCreate}
        isSubmitting={isCreating}
        error={formError}
      />

      <FlashcardSetDetail set={openSet} onClose={() => setOpenSetId(null)} />
    </div>
  );
}
