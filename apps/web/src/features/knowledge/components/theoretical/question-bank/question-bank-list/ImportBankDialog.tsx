import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../../shared/queryKeys";
import { useToast } from "../../../../../../shared/hooks/useToast";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { BaseModal, Button, Download, FieldLabel, FileDropzone, FileUpload, X } from "@tapizlabs/ui";
import { QuestionImportPreview } from "./QuestionImportPreview";
import type { ImportedQuestionDraft, ImportBankDialogProps } from "./types";
import { createEmptyImportedQuestion, ensureValidOptions, parseImportPayload } from "./utils";

export function ImportBankDialog({ subjectId, onImported, onClose }: ImportBankDialogProps) {
  const { t } = useTranslation("knowledge");
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [bankName, setBankName] = useState("");
  const [importedQuestions, setImportedQuestions] = useState<ImportedQuestionDraft[]>([]);

  const clearImportState = () => {
    setBankName("");
    setImportedQuestions([]);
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
          tags:        q.tags.map((t) => ({ name: t.name.trim(), color: t.color?.trim() || "#3b7fd4" })).filter((t) => t.name),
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
      onClose();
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

  const handleFiles = async (files: FileList) => {
    const file = files[0];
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
    <BaseModal
      isOpen
      onClose={onClose}
      size="xl"
      icon={<FileUpload size={18} />}
      title={t("banks.importSectionTitle")}
      subtitle={t("banks.importSectionHint")}
      footer={
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("banks.cancel")}</Button>
          <Button variant="primary" icon={<Download size={15} />} disabled={importedQuestions.length === 0} loading={importMutation.isPending} onClick={() => importMutation.mutate()}>
            {t("banks.importCreate")}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-left">
        <div>
          <FieldLabel htmlFor="import-bank-name">{t("banks.nameLabel")}</FieldLabel>
          <input id="import-bank-name" className="input-field w-full" value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder={t("banks.namePlaceholder")} />
        </div>
        {importedQuestions.length === 0 ? (
          <FileDropzone accept="application/json,.json" title={t("banks.dropTitle")} actionLabel={t("banks.chooseFile")} onFilesSelected={(files) => void handleFiles(files)} />
        ) : (
          <Button variant="ghost" size="sm" icon={<X size={15} />} onClick={clearImportState}>{t("examDraw.resetInputs")}</Button>
        )}

        <QuestionImportPreview
          questions={importedQuestions}
          onAddQuestion={() => setImportedQuestions((current) => [...current, createEmptyImportedQuestion()])}
          onQuestionChange={setQuestion}
          onQuestionDelete={(index) => setImportedQuestions((current) => current.filter((_, currentIndex) => currentIndex !== index))}
        />
      </div>
    </BaseModal>
  );
}
