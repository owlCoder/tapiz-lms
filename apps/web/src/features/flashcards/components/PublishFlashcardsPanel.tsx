import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { BaseModal, Button, Check, CheckSquare, EmptyState, FieldLabel, FormError, InfoBanner, Layers, X } from "@tapizlabs/ui";
import { MAX_PUBLISHED_FLASHCARD_QUESTIONS } from "@tapizlabs/sdk/flashcards";
import { usePublishFromBank } from "../hooks/usePublishedFlashcards";
import { useApiError } from "../../../shared/hooks/useApiError";
import { CheckMark } from "../../../shared/components/ui/CheckMark";
import { Pagination } from "../../../shared/components/shared/Pagination";

interface PublishFlashcardsPanelProps {
  isOpen: boolean;
  bankId: number;
  bankName: string;
  subjectId: number;
  onClose: () => void;
  onPublished: () => void;
}

const PAGE_SIZE = 10;

/**
 * Lets an assistant hand-pick bank questions and turn them into a flashcard set for a subject's
 * students. The set is created as a draft, so this panel never exposes anything on its own; the
 * assistant releases it from the set list afterwards.
 */
export function PublishFlashcardsPanel({
  isOpen,
  bankId,
  bankName,
  subjectId,
  onClose,
  onPublished,
}: PublishFlashcardsPanelProps) {
  const { t } = useTranslation("flashcards");
  const { resolveApiError } = useApiError();
  const [name, setName] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { mutate: publish, isPending } = usePublishFromBank();

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge", "bank-questions", bankId, page],
    queryFn: () => bankService.getQuestions(bankId, page, PAGE_SIZE).then((r) => r.data),
    enabled: isOpen,
  });

  const questions = data?.data ?? [];
  const totalPages = data?.totalPages ?? 0;

  /*
   * There is deliberately no reset effect here. Selection has to persist while the assistant
   * pages through the bank, and resetting on open/bank change via `useEffect` + setState causes
   * a cascading re-render (and trips `react-hooks/set-state-in-effect`). The caller instead
   * mounts this panel with a `key` per bank, so a fresh open gets fresh state for free.
   */
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const atCap = selectedIds.length >= MAX_PUBLISHED_FLASHCARD_QUESTIONS;

  const toggle = (questionId: number) => {
    setSelectedIds((current) =>
      current.includes(questionId)
        ? current.filter((id) => id !== questionId)
        : current.length >= MAX_PUBLISHED_FLASHCARD_QUESTIONS
          ? current
          : [...current, questionId],
    );
  };

  const selectPage = () => {
    setSelectedIds((current) => {
      const merged = new Set(current);
      for (const question of questions) {
        if (merged.size >= MAX_PUBLISHED_FLASHCARD_QUESTIONS) break;
        merged.add(question.id);
      }
      return Array.from(merged);
    });
  };

  const canSubmit = name.trim().length > 0 && selectedIds.length > 0 && !isPending;

  const submit = () => {
    if (!canSubmit) return;
    setError(null);
    publish(
      { bankId, payload: { name: name.trim(), subjectId, questionIds: selectedIds } },
      {
        onSuccess: () => onPublished(),
        onError: (e) => setError(resolveApiError(e, t("publish.error"))),
      },
    );
  };

  if (!isOpen) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={t("publish.title")}
      subtitle={bankName}
      icon={<Layers size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose} disabled={isPending}>{t("publish.cancel")}</Button>
          <Button icon={<Check size={15} />} disabled={!canSubmit} loading={isPending} onClick={submit}>{t("publish.submit")}</Button>
        </>
      )}
    >
      <div className="space-y-3 text-left">
        <p className="text-sm text-txt-3">{t("publish.info")}</p>

        <div>
          <FieldLabel htmlFor="publish-set-name">{t("publish.nameLabel")}</FieldLabel>
          <input id="publish-set-name" className="input-field w-full" placeholder={t("publish.namePlaceholder")} value={name} onChange={(event) => setName(event.target.value)} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-txt-1">{t("publish.selectedCount", { count: selectedIds.length })}</p>
          <Button icon={<CheckSquare size={15} />} size="sm" variant="secondary" onClick={selectPage} disabled={questions.length === 0 || atCap}>
            {t("publish.selectPage")}
          </Button>
        </div>

        {atCap && (
          <InfoBanner variant="warn" text={t("publish.capReached", { max: MAX_PUBLISHED_FLASHCARD_QUESTIONS })} />
        )}

        {isLoading ? (
          <PageLoadingState />
        ) : questions.length === 0 ? (
          <EmptyState size="compact" surface={false} icon={<Layers />} title={t("publish.noQuestions")} />
        ) : (
          <>
            <ul className="overflow-hidden rounded-xl border border-border">
              {questions.map((question) => {
                const isSelected = selectedSet.has(question.id);
                return (
                  <li key={question.id} className="border-t border-border first:border-t-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      disabled={!isSelected && atCap}
                      onClick={() => toggle(question.id)}
                      className="flex w-full cursor-pointer items-start gap-3 px-3 py-2.5 text-left hover:bg-(--tapiz-bg-soft) disabled:cursor-default disabled:opacity-50"
                    >
                      <span className="mt-0.5"><CheckMark checked={isSelected} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-txt-1">{question.text}</span>
                        <span className="block truncate text-xs text-txt-4">
                          {t("publish.answerPreview", {
                            answer:
                              question.explanation?.trim()
                              || question.options.filter((option) => option.is_correct).map((option) => option.text).join(", ")
                              || t("publish.noAnswer"),
                          })}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={setPage}
              totalItems={data?.total ?? 0}
              pageSize={PAGE_SIZE}
            />
          </>
        )}

        {error && <FormError message={error} />}
      </div>
    </BaseModal>
  );
}
