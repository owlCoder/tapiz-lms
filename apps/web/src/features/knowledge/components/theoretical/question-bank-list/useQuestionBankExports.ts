import { useState } from "react";
import { useTranslation } from "react-i18next";
import { bankService } from "@tapizlabs/sdk/resources/knowledge/knowledgeService";
import { env } from "../../../../../lib/env";
import type { QuestionDetailDto } from "../../../models/QuestionBank";

interface UseQuestionBankExportsParams {
  showToast: (message: string, success: boolean) => void;
}

const toSafeFileName = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\w\u0400-\u04ff-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export function useQuestionBankExports({ showToast }: UseQuestionBankExportsParams) {
  const { t } = useTranslation("knowledge");
  const [exportingBankId, setExportingBankId] = useState<number | null>(null);
  const [loadingPdfBankId, setLoadingPdfBankId] = useState<number | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfDialogBank, setPdfDialogBank] = useState<{ id: number; name: string; questions: QuestionDetailDto[] } | null>(null);

  const handleExport = async (bankId: number, bankName: string) => {
    try {
      setExportingBankId(bankId);
      const [bankResponse, tagsResponse] = await Promise.all([bankService.get(bankId), bankService.listTags(bankId)]);

      const exportPayload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        bank: {
          id: bankResponse.data.id,
          name: bankResponse.data.name,
          subjectId: bankResponse.data.subject_id,
        },
        tags: tagsResponse.data.map((tag) => ({
          name: tag.name,
          color: tag.color,
        })),
        questions: bankResponse.data.questions.map((question) => ({
          text: question.text,
          type: question.type,
          points: question.points,
          explanation: question.explanation,
          options: question.options.map((option) => ({
            text: option.text,
            is_correct: option.is_correct,
          })),
          tags: ((question as typeof question & { tags?: { name: string; color: string }[] }).tags ?? []).map((tag) => ({
            name: tag.name,
            color: tag.color,
          })),
        })),
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${toSafeFileName(bankName || "question-bank")}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast(t("banks.exportSuccess"), true);
    } catch {
      showToast(t("banks.exportError"), false);
    } finally {
      setExportingBankId(null);
    }
  };

  const handleOpenPdfDialog = async (bankId: number, bankName: string) => {
    try {
      setLoadingPdfBankId(bankId);
      const bankResponse = await bankService.get(bankId);
      setPdfDialogBank({ id: bankId, name: bankName, questions: bankResponse.data.questions });
    } catch {
      showToast(t("banks.exportError"), false);
    } finally {
      setLoadingPdfBankId(null);
    }
  };

  const handlePdfExportConfirm = async (selectedIds: number[], title: string, includeAnswers: boolean) => {
    if (!pdfDialogBank) return;

    setExportingPdf(true);

    try {
      const selectedQuestions = pdfDialogBank.questions.filter((question) => selectedIds.includes(question.id));
      const response = await fetch(`${env.pdfApiUrl}/api/pdf/question-bank`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          exportedAt: new Date().toISOString(),
          includeAnswers,
          questions: selectedQuestions.map((question) => ({
            id: question.id,
            text: question.text,
            type: question.type,
            points: question.points,
            explanation: question.explanation,
            options: question.options.map((option) => ({ text: option.text, is_correct: option.is_correct })),
          })),
        }),
      });

      if (!response.ok) throw new Error("PDF generation failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${toSafeFileName(title || pdfDialogBank.name)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      showToast(t("banks.pdfExportSuccess"), true);
      setPdfDialogBank(null);
    } catch {
      showToast(t("banks.pdfExportError"), false);
    } finally {
      setExportingPdf(false);
    }
  };

  return {
    exportingBankId,
    loadingPdfBankId,
    exportingPdf,
    pdfDialogBank,
    setPdfDialogBank,
    handleExport,
    handleOpenPdfDialog,
    handlePdfExportConfirm,
  };
}
