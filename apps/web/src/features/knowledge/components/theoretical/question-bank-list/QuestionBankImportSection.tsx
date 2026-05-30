import { useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../shared/queryKeys";
import { useToast } from "../../../../../shared/hooks/useToast";
import { bankService } from "../../../services/knowledgeService";
import * as Icon from "../../../../../shared/components/icons";
import type { QuestionDetailDto } from "../../../models/QuestionBank";
import { QuestionBankImportControls } from "./QuestionBankImportControls";
import { QuestionImportPreview } from "./QuestionImportPreview";
import type { ImportedQuestionDraft, QuestionBankImportSectionProps } from "./types";
import { createEmptyImportedQuestion, ensureValidOptions, parseImportPayload } from "./utils";

export function QuestionBankImportSection({ subjectId, onImported }: QuestionBankImportSectionProps) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bankName, setBankName] = useState("");
  const [importedQuestions, setImportedQuestions] = useState<ImportedQuestionDraft[]>([]);

  const clearImportState = () => {
    setBankName("");
    setImportedQuestions([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const importMutation = useMutation({
    mutationFn: async () => {
      const sanitizedBankName = bankName.trim();
      if (!sanitizedBankName) throw new Error("missing-bank-name");

      const validQuestions = importedQuestions
        .map((question) => ({
          ...question,
          text: question.text.trim(),
          explanation: question.explanation.trim(),
          options: ensureValidOptions(question.type, question.options),
        }))
        .filter((question) => question.text.length > 0 && question.options.length >= 2);

      if (validQuestions.length === 0) throw new Error("missing-questions");

      const createdBank = await bankService.create(subjectId, sanitizedBankName);
      const newBankId = createdBank.data.id;
      const bulkPayload = validQuestions.map((question) => ({
        text: question.text,
        type: question.type,
        points: question.points,
        explanation: question.explanation,
        options: question.options,
      }));

      const createdQuestionsResponse = await bankService.addQuestionsBulk(newBankId, bulkPayload);
      const createdQuestions = createdQuestionsResponse.data;
      const uniqueTagByName = new Map<string, { name: string; color: string }>();

      validQuestions.forEach((question) => {
        question.tags.forEach((tag) => {
          const normalized = tag.name.trim().toLowerCase();
          if (!normalized) return;
          if (!uniqueTagByName.has(normalized)) {
            uniqueTagByName.set(normalized, { name: tag.name.trim(), color: tag.color?.trim() || "#6366f1" });
          }
        });
      });

      const tagIdByName = new Map<string, number>();
      for (const [normalizedName, tagData] of uniqueTagByName.entries()) {
        const createdTag = await bankService.createTag(newBankId, tagData.name, tagData.color);
        tagIdByName.set(normalizedName, createdTag.data.id);
      }

      const tagAssignments: Array<Promise<unknown>> = [];
      createdQuestions.forEach((createdQuestion: QuestionDetailDto, index: number) => {
        const tagIds = validQuestions[index].tags
          .map((tag) => tagIdByName.get(tag.name.trim().toLowerCase()))
          .filter((tagId): tagId is number => typeof tagId === "number");
        if (tagIds.length > 0) tagAssignments.push(bankService.setQuestionTags(createdQuestion.id, tagIds));
      });
      await Promise.all(tagAssignments);

      await queryClient.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      await queryClient.invalidateQueries({ queryKey: qk.questionBank(newBankId) });
      await queryClient.invalidateQueries({ queryKey: qk.bankTags(newBankId) });

      return { count: createdQuestions.length, bankId: newBankId };
    },
    onSuccess: ({ count, bankId }) => {
      showToast(t("banks.importSuccess", { count }), true);
      clearImportState();
      onImported?.(bankId);
    },
    onError: (error) => {
      if (error instanceof Error && error.message === "missing-bank-name") {
        showToast(t("banks.nameRequired"), false);
        return;
      }
      if (error instanceof Error && error.message === "missing-questions") {
        showToast(t("banks.importInvalid"), false);
        return;
      }
      showToast(t("banks.importError"), false);
    },
  });

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseImportPayload(await file.text());
      if (parsed.questions.length === 0) {
        showToast(t("banks.importInvalid"), false);
        return;
      }
      setImportedQuestions(parsed.questions);
      if (!bankName.trim()) {
        setBankName(parsed.bankName || file.name.replace(/\.json$/i, ""));
      }
    } catch {
      showToast(t("banks.importInvalid"), false);
    }
  };

  const setQuestion = (index: number, nextQuestion: ImportedQuestionDraft) => {
    setImportedQuestions((current) => current.map((question, questionIndex) => (
      questionIndex === index ? nextQuestion : question
    )));
  };

  return (
    <div
      className="space-y-3 p-4"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border-hi)",
        borderTop: "2px solid var(--color-primary-300)",
      }}
    >
      <div className="flex items-center gap-3 mb-1">
        <div
          className="flex items-center justify-center w-8 h-8 shrink-0"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
        >
          <Icon.FileUpload size={14} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            {t("banks.importSectionTitle")}
          </p>
          <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>{t("banks.importSectionHint")}</p>
        </div>
      </div>

      <QuestionBankImportControls
        bankName={bankName}
        importedQuestionsCount={importedQuestions.length}
        fileInputRef={fileInputRef}
        onBankNameChange={setBankName}
        onClear={clearImportState}
        onFileChange={(event) => void handleFileChange(event)}
      />

      <QuestionImportPreview
        questions={importedQuestions}
        isImporting={importMutation.isPending}
        onAddQuestion={() => setImportedQuestions((current) => [...current, createEmptyImportedQuestion()])}
        onImport={() => importMutation.mutate()}
        onQuestionChange={setQuestion}
        onQuestionDelete={(index) => setImportedQuestions((current) => current.filter((_, currentIndex) => currentIndex !== index))}
      />
    </div>
  );
}
