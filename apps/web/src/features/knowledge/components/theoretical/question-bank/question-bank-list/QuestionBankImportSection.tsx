import { useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../../shared/queryKeys";
import { useToast } from "../../../../../../shared/hooks/useToast";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { Button, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { QuestionBankImportControls } from "./QuestionBankImportControls";
import { QuestionImportPreview } from "./QuestionImportPreview";
import type { ImportedQuestionDraft, QuestionBankImportSectionProps } from "./types";
import { createEmptyImportedQuestion, ensureValidOptions, parseImportPayload } from "./utils";

export function QuestionBankImportSection({ subjectId, onImported }: QuestionBankImportSectionProps) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [bankName, setBankName] = useState("");
  const [importedQuestions, setImportedQuestions] = useState<ImportedQuestionDraft[]>([]);

  const clearImportState = () => {
    setBankName("");
    setImportedQuestions([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const closePanel = () => {
    setOpen(false);
    clearImportState();
  };

  const importMutation = useMutation({
    mutationFn: async () => {
      const sanitizedBankName = bankName.trim();
      if (!sanitizedBankName) throw new Error("missing-bank-name");

      const validQuestions = importedQuestions
        .map((q) => ({
          text:        q.text.trim(),
          type:        q.type,
          points:      q.points,
          explanation: q.explanation.trim(),
          options:     ensureValidOptions(q.type, q.options),
          tags:        q.tags.map((t) => ({ name: t.name.trim(), color: t.color?.trim() || "#6366f1" })).filter((t) => t.name),
        }))
        .filter((q) => q.text.length > 0 && q.options.length >= 2);

      if (validQuestions.length === 0) throw new Error("missing-questions");

      const { data } = await bankService.importBank(subjectId, sanitizedBankName, validQuestions);

      await queryClient.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      await queryClient.invalidateQueries({ queryKey: qk.questionBank(data.id) });
      await queryClient.invalidateQueries({ queryKey: qk.bankTags(data.id) });

      return { count: data.questionCount, bankId: data.id };
    },
    onSuccess: ({ count, bankId }) => {
      showToast(t("banks.importSuccess", { count }), true);
      closePanel();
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
    <>
      <div className="rounded-lg flex h-full flex-col gap-4 border border-border bg-ink-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-300/8 ring-1 ring-inset ring-primary-300/15">
            <Icon.FileUpload size={16} className="text-primary-300" />
          </div>
          <div>
            <p className="text-sm font-semibold text-txt-1">
              {t("banks.importSectionTitle")}
            </p>
            <p className="text-xs text-txt-4">{t("banks.importSectionHint")}</p>
          </div>
        </div>

        <div className="mt-auto">
          <Button
            className="w-full justify-center"
            size="sm"
            icon={<Icon.FileUpload size={14} />}
            onClick={() => setOpen(true)}
          >
            {t("banks.import")}
          </Button>
        </div>
      </div>

      <SidePanel
        isOpen={open}
        onClose={closePanel}
        title={t("banks.importSectionTitle")}
        icon={<Icon.FileUpload size={18} className="text-primary-300" />}
        closeLabel={t("banks.cancel")}
      >
        <div className="space-y-4">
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
      </SidePanel>
    </>
  );
}
