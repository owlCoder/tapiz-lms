import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Download, FileUpload, Plus, Trash } from "../../../../shared/components/icons";
import { BankTagsPanel } from "./BankTagsPanel";
import { qk } from "../../../../shared/queryKeys";
import { useToast } from "../../../../shared/hooks/useToast";
import { bankService } from "../../services/knowledgeService";
import type { QuestionTagDto } from "../../models/QuestionBank";
import {
  QuestionCard,
  QuestionInlineForm,
  useQuestionBankDetailManager,
  type QuestionWithTags,
} from "./question-bank-detail";

interface Props {
  bankId: number;
  bankName: string;
  subjectId: number;
  autoOpenForm?: boolean;
}

function QuestionBankDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      {[0, 1, 2].map((index) => (
        <div key={index} className="space-y-2 border border-border-hi bg-ink-300 px-4 py-3">
          <div className="flex justify-between gap-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-4 w-full" />
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
          <div className="space-y-1 pl-2">
            {[0, 1, 2].map((optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-2">
                <Skeleton className="h-3 w-3 rounded-full" />
                <Skeleton className="h-3 w-36" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function QuestionBankDetail({ bankId, bankName, subjectId, autoOpenForm = false }: Props) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const manager = useQuestionBankDetailManager({ bankId, subjectId, autoOpenForm });
  const importInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  if (manager.isLoading) return <QuestionBankDetailSkeleton />;
  if (!manager.bank) return null;

  const toSafeFileName = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^\w\u0400-\u04ff-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  const handleExport = () => {
    const exportPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      bank: {
        id: manager.bank?.id,
        name: manager.bank?.name,
        subjectId: manager.bank?.subject_id,
      },
      questions: manager.questions.map((question) => ({
        text: question.text,
        type: question.type,
        points: question.points,
        explanation: question.explanation,
        options: question.options.map((option) => ({
          text: option.text,
          is_correct: option.is_correct,
        })),
        tags: (question.tags ?? []).map((tag) => ({
          name: tag.name,
          color: tag.color,
        })),
      })),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${toSafeFileName(manager.bank?.name ?? "question-bank")}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast(t("banks.exportSuccess"), true);
  };

  const ensureTag = async (
    tagName: string,
    tagColor: string | undefined,
    existingByName: Map<string, QuestionTagDto>,
  ): Promise<number> => {
    const normalized = tagName.trim().toLowerCase();
    const existing = existingByName.get(normalized);
    if (existing) return existing.id;

    const created = await bankService.createTag(bankId, tagName.trim(), tagColor);
    existingByName.set(normalized, created.data);
    return created.data.id;
  };

  const handleImportChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as unknown;
      const importedQuestionsRaw = Array.isArray(parsed)
        ? parsed
        : typeof parsed === "object" && parsed !== null && Array.isArray((parsed as { questions?: unknown[] }).questions)
          ? (parsed as { questions: unknown[] }).questions
          : [];

      if (importedQuestionsRaw.length === 0) {
        showToast(t("banks.importInvalid"), false);
        return;
      }

      const tagMap = new Map<string, QuestionTagDto>(
        manager.bankTags.map((tag) => [tag.name.trim().toLowerCase(), tag]),
      );

      let importedCount = 0;
      for (const entry of importedQuestionsRaw) {
        if (!entry || typeof entry !== "object") continue;
        const candidate = entry as {
          text?: unknown;
          type?: unknown;
          points?: unknown;
          explanation?: unknown;
          options?: unknown;
          tags?: unknown;
        };

        const text = typeof candidate.text === "string" ? candidate.text.trim() : "";
        if (!text) continue;

        const type = candidate.type === "multiple" || candidate.type === "truefalse" ? candidate.type : "single";
        const points = typeof candidate.points === "number" && Number.isFinite(candidate.points) ? candidate.points : 1;
        const explanation = typeof candidate.explanation === "string" ? candidate.explanation : "";

        const rawOptions = Array.isArray(candidate.options) ? candidate.options : [];
        const normalizedOptions = rawOptions
          .map((option) =>
            typeof option === "object" && option !== null
              ? {
                  text: String((option as { text?: unknown }).text ?? "").trim(),
                  is_correct: Boolean((option as { is_correct?: unknown }).is_correct),
                }
              : { text: "", is_correct: false },
          )
          .filter((option) => option.text.length > 0);

        const options =
          type === "truefalse"
            ? [
                { text: "Tačno", is_correct: normalizedOptions[0]?.is_correct ?? true },
                { text: "Netačno", is_correct: !(normalizedOptions[0]?.is_correct ?? true) },
              ]
            : normalizedOptions.length >= 2
              ? normalizedOptions
              : [];

        if (type !== "truefalse" && options.length < 2) continue;
        if (type !== "truefalse" && !options.some((option) => option.is_correct)) {
          options[0] = { ...options[0], is_correct: true };
        }
        if (type === "single") {
          let found = false;
          for (const option of options) {
            if (option.is_correct && !found) {
              found = true;
              continue;
            }
            if (found) option.is_correct = false;
          }
        }

        const createdQuestion = await bankService.addQuestion(bankId, {
          text,
          type,
          points,
          explanation,
          options,
        });

        const rawTags = Array.isArray(candidate.tags) ? candidate.tags : [];
        const tagIds: number[] = [];
        for (const rawTag of rawTags) {
          if (!rawTag || typeof rawTag !== "object") continue;
          const tagName = String((rawTag as { name?: unknown }).name ?? "").trim();
          if (!tagName) continue;
          const tagColorValue = (rawTag as { color?: unknown }).color;
          const tagColor = typeof tagColorValue === "string" && tagColorValue.trim() ? tagColorValue : undefined;
          const tagId = await ensureTag(tagName, tagColor, tagMap);
          tagIds.push(tagId);
        }

        if (tagIds.length > 0) {
          await bankService.setQuestionTags(createdQuestion.data.id, tagIds);
        }

        importedCount += 1;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.questionBank(bankId) }),
        queryClient.invalidateQueries({ queryKey: qk.questionBanks(subjectId) }),
        queryClient.invalidateQueries({ queryKey: qk.bankTags(bankId) }),
      ]);

      if (importedCount === 0) {
        showToast(t("banks.importInvalid"), false);
      } else {
        showToast(t("banks.importSuccess", { count: importedCount }), true);
      }
    } catch {
      showToast(t("banks.importError"), false);
    } finally {
      setImporting(false);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-txt-1">{bankName}</h3>
          <p className="mt-0.5 text-xs text-txt-4">
            {t("banks.questions_other", { count: manager.questions.length })}
          </p>
        </div>
        {!manager.isFormOpen && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleImportChange(event)}
            />
            <Button size="sm" variant="secondary" icon={<Download size={13} />} onClick={handleExport}>
              {t("banks.export")}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<FileUpload size={13} />}
              loading={importing}
              onClick={() => importInputRef.current?.click()}
            >
              {t("banks.import")}
            </Button>
            <Button icon={<Plus size={15} />} onClick={manager.openNew}>
              {t("banks.addQuestion")}
            </Button>
          </div>
        )}
      </div>

      <BankTagsPanel bankId={bankId} />

      {manager.isFormOpen && (
        <QuestionInlineForm
          title={manager.editingQuestion ? t("banks.editQuestionTitle") : t("banks.newQuestion")}
          form={manager.form}
          setForm={manager.setForm}
          onSubmit={manager.submitQuestion}
          onCancel={manager.cancelForm}
          isPending={manager.isSaving}
          bankTags={manager.bankTags}
          selectedTagIds={manager.selectedTagIds}
          onToggleTag={manager.toggleTag}
        />
      )}

      {manager.questions.length === 0 && !manager.isFormOpen ? (
        <div className="border border-dashed border-border-hi py-10 text-center">
          <p className="text-sm text-txt-3">{t("banks.noQuestionsEmpty")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {manager.questions.map((question: QuestionWithTags, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={index}
              bankId={bankId}
              bankTags={manager.bankTags}
              typeLabel={t(`banks.typeLabels.${question.type}`)}
              pointLabel={question.points === 1 ? t("banks.pointSingular") : t("banks.pointPlural")}
              explanationPrefix={t("banks.explanationPrefix")}
              onEdit={manager.openEdit}
              onDelete={(targetQuestion) => manager.setConfirmDeleteQuestion(targetQuestion)}
              editTitle={t("banks.editQuestion")}
              deleteTitle={t("banks.deleteQuestion")}
            />
          ))}
        </div>
      )}

      {manager.confirmDeleteQuestion && (
        <ConfirmDialog
          title={t("banks.deleteQuestionTitle")}
          description={`Pitanje "${manager.confirmDeleteQuestion.text.slice(0, 60)}${
            manager.confirmDeleteQuestion.text.length > 60 ? "..." : ""
          }" će biti trajno obrisano.`}
          confirmLabel={t("banks.deleteQuestionConfirm")}
          danger
          icon={<Trash size={16} />}
          loading={manager.isDeleting}
          onConfirm={() => manager.confirmDelete(manager.confirmDeleteQuestion!.id)}
          onCancel={() => manager.setConfirmDeleteQuestion(null)}
        />
      )}
    </div>
  );
}
