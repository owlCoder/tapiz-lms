import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { bankService } from "@tapizlabs/sdk/knowledge";
import {
  Button,
  Check,
  Checkbox,
  FieldLabel,
  FormError,
  InfoBanner,
  Input,
  Layers,
  Pagination,
  Skeleton,
  SidePanel,
  X,
} from "@tapizlabs/ui";
import { MAX_PUBLISHED_FLASHCARD_QUESTIONS } from "@tapizlabs/sdk/flashcards";
import { usePublishFromBank } from "../hooks/usePublishedFlashcards";
import { useApiError } from "../../../shared/hooks/useApiError";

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
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("publish.title")}
      subtitle={bankName}
      icon={<Layers size={18} className="text-primary-300" />}
      width="md"
      closeLabel={t("publish.cancel")}
      footer={
        <div className="flex gap-2">
          <Button fullWidth icon={<Check size={14} />} disabled={!canSubmit} loading={isPending} onClick={submit}>
            {t("publish.submit")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onClose} disabled={isPending}>
            {t("publish.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <InfoBanner text={t("publish.info")} />

        <div className="space-y-1.5">
          <FieldLabel htmlFor="publish-set-name">{t("publish.nameLabel")}</FieldLabel>
          <Input
            id="publish-set-name"
            placeholder={t("publish.namePlaceholder")}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-txt-4">
            {t("publish.selectedCount", { count: selectedIds.length })}
          </p>
          <Button size="sm" variant="secondary" onClick={selectPage} disabled={questions.length === 0 || atCap}>
            {t("publish.selectPage")}
          </Button>
        </div>

        {atCap && (
          <InfoBanner variant="warn" text={t("publish.capReached", { max: MAX_PUBLISHED_FLASHCARD_QUESTIONS })} />
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-hi py-10 text-center">
            <p className="text-sm text-txt-3">{t("publish.noQuestions")}</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {questions.map((question) => {
                const isSelected = selectedSet.has(question.id);
                return (
                  <label
                    key={question.id}
                    className="flex cursor-pointer gap-3 rounded-xl border border-border/60 bg-ink-200 p-3 transition-colors hover:border-primary-300/40"
                  >
                    <Checkbox
                      checked={isSelected}
                      disabled={!isSelected && atCap}
                      onChange={() => toggle(question.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-txt-1">{question.text}</p>
                      <p className="mt-1 truncate text-2xs text-txt-4">
                        {t("publish.answerPreview", {
                          answer:
                            question.explanation?.trim()
                            || question.options.filter((option) => option.is_correct).map((option) => option.text).join(", ")
                            || t("publish.noAnswer"),
                        })}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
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
    </SidePanel>
  );
}
