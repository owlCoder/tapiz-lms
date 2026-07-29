import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Button, FieldLabel, Layers, Select, Skeleton, University } from "@tapizlabs/ui";
import { useEnrolledSubjects } from "../../subjects/hooks/useSubjectQueries";
import { usePublishedSetsForSubject, useStudentPublishedFlashcards } from "../hooks/usePublishedFlashcards";
import { FlashcardStudyMode } from "./FlashcardStudyMode";

/**
 * Sets an assistant has published to one of the student's subjects. Read-only by design: there
 * is no edit or delete affordance here, because these sets belong to the teaching staff who
 * curated them.
 */
export function PublishedSetsForStudent() {
  const { t } = useTranslation("flashcards");
  const { data: subjects = [] } = useEnrolledSubjects();
  const [subjectId, setSubjectId] = useState<number | "">("");
  const [studySetId, setStudySetId] = useState<number | null>(null);

  const effectiveSubjectId = subjectId === "" ? null : Number(subjectId);
  const { data: sets = [], isLoading } = usePublishedSetsForSubject(effectiveSubjectId);
  const { data: cards = [] } = useStudentPublishedFlashcards(studySetId);

  const studySet = sets.find((set) => set.id === studySetId) ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-txt-1">{t("fromTeachers.title")}</h2>
          <p className="mt-1 text-sm text-txt-4">{t("fromTeachers.subtitle")}</p>
        </div>
        <div className="space-y-1.5 sm:w-64">
          <FieldLabel htmlFor="published-sets-subject">{t("fromTeachers.subjectLabel")}</FieldLabel>
          <Select
            id="published-sets-subject"
            value={String(subjectId)}
            onChange={(event) => {
              setSubjectId(event.target.value === "" ? "" : Number(event.target.value));
              setStudySetId(null);
            }}
          >
            <option value="">{t("fromTeachers.subjectPlaceholder")}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {effectiveSubjectId === null ? (
        <div className="rounded-2xl border border-dashed border-border-hi py-12 text-center">
          <University aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-primary-300 opacity-40" />
          <p className="text-sm text-txt-3">{t("fromTeachers.pickSubject")}</p>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : sets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-hi py-12 text-center">
          <Layers aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-primary-300 opacity-40" />
          <p className="text-sm text-txt-3">{t("fromTeachers.empty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((set) => (
            <article
              key={set.id}
              className="relative isolate flex min-h-36 flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-border-hi/80 hover:shadow-md"
            >
              <Layers aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-6 h-28 w-28 rotate-12 text-primary-300 opacity-[0.05]" />
              <div className="relative flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                  <Layers size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-txt-1">{set.name}</p>
                  <p className="truncate text-xs text-txt-3">
                    {set.subjectName} {set.subjectAcademicYear}
                  </p>
                </div>
              </div>
              <p className="relative text-xs text-txt-4">{t("list.cardCount", { count: set.cardCount })}</p>
              <div className="relative mt-auto flex items-center border-t border-border/50 pt-3">
                <Button variant="primary" size="sm" icon={<ArrowRight size={13} />} onClick={() => setStudySetId(set.id)}>
                  {t("fromTeachers.study")}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {studySet && cards.length > 0 && (
        <FlashcardStudyMode cards={cards} title={studySet.name} onClose={() => setStudySetId(null)} />
      )}
    </section>
  );
}
