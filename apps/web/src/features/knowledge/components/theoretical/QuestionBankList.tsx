import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { bankService } from "../../services/knowledgeService";
import { useToast } from "../../../../shared/hooks/useToast";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../../shared/components/icons";
import { QuestionBankDetail } from "./QuestionBankDetail";
import {
  QuestionBankCreatePanel,
  QuestionBankEmptyState,
  ExportQuestionBankPdfDialog,
  QuestionBankImportSection,
  QuestionBankListSkeleton,
  QuestionBankRows,
  useQuestionBankExports,
} from "./question-bank-list";
import { env } from "../../../../lib/env";
import type { QuestionBankSummaryDto, BankAttemptExportRowDto } from "../../models/QuestionBank";

interface Props {
  subjectId: number;
}

const PAGE_SIZE = 10;

export function QuestionBankList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const { showToast } = useToast();

  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [openWithForm, setOpenWithForm] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [deletingBankId, setDeletingBankId] = useState<number | null>(null);
  const [renamingBankId, setRenamingBankId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [pageState, setPageState] = useState<{ subjectId: number; page: number }>({ subjectId, page: 1 });

  const page = pageState.subjectId === subjectId ? pageState.page : 1;

  const setPage = (nextPage: number) => {
    setPageState({ subjectId, page: nextPage });
  };
  const {
    exportingBankId,
    loadingPdfBankId,
    exportingPdf,
    pdfDialogBank,
    setPdfDialogBank,
    handleExport,
    handleOpenPdfDialog,
    handlePdfExportConfirm,
  } = useQuestionBankExports({ showToast });

  const closeRename = () => {
    setRenamingBankId(null);
    setRenameValue("");
  };

  const openBank = (bankId: number, withForm: boolean) => {
    closeRename();
    setOpenWithForm(withForm);
    setSelectedBankId(bankId);
  };

  const { data: bankPage, isLoading } = useQuery({
    queryKey: [...qk.questionBanks(subjectId), page],
    queryFn: () => bankService.list(subjectId, page, PAGE_SIZE).then((response) => response.data),
  });

  const banks = bankPage?.data ?? [];
  const totalPages = bankPage?.totalPages ?? 1;
  const hasBanks = (bankPage?.total ?? 0) > 0;

  const createMutation = useMutation({
    mutationFn: () => bankService.create(subjectId, newName.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setShowCreate(false);
      setNewName("");
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ bankId, name }: { bankId: number; name: string }) => bankService.update(bankId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      showToast(t("banks.renameSuccess"), true);
      closeRename();
    },
    onError: () => showToast(t("banks.renameError"), false),
  });

  const { data: deleteSummary } = useQuery({
    queryKey: ["bankDeleteSummary", deletingBankId],
    queryFn: () => bankService.getDeleteSummary(deletingBankId!).then((r) => r.data),
    enabled: deletingBankId !== null,
  });

  const [exportingScores, setExportingScores] = useState(false);

  const handleExportScores = useCallback(async (bankId: number, bankName: string) => {
    setExportingScores(true);
    try {
      const rows: BankAttemptExportRowDto[] = (await bankService.getAttemptsExport(bankId)).data;
      const response = await fetch(`${env.VITE_PDF_API_URL}/api/pdf/quiz-scores`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankName,
          rows: rows.map((r) => ({
            quizTitle:    r.quizTitle,
            studentIndex: `${r.smer}/${r.studentIndex}/${r.enrollmentYear}`,
            firstName:    r.firstName,
            lastName:     r.lastName,
            score:        r.score,
            maxScore:     r.maxScore,
            submittedAt:  r.submittedAt,
          })),
        }),
      });
      if (!response.ok) throw new Error("PDF generation failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `poeni-banka-${bankId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast(t("banks.exportScoresError"), false);
    } finally {
      setExportingScores(false);
    }
  }, [showToast, t]);

  const deleteMutation = useMutation({
    mutationFn: (bankId: number) => bankService.delete(bankId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      showToast(t("banks.deleteBankSuccess"), true);
      setDeletingBankId(null);
    },
    onError: () => {
      showToast(t("banks.deleteBankError"), false);
      setDeletingBankId(null);
    },
  });

  if (isLoading) return <QuestionBankListSkeleton />;

  if (selectedBankId) {
    const bank = banks.find((item) => item.id === selectedBankId);

    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" icon={<Icon.ChevronLeft size={13} />} onClick={() => setSelectedBankId(null)}>
          {t("banks.allBanks")}
        </Button>
        {bank && <QuestionBankDetail bankId={selectedBankId} bankName={bank.name} subjectId={subjectId} autoOpenForm={openWithForm} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        {!showCreate && (
          <Button size="sm" icon={<Icon.Plus size={15} />} onClick={() => setShowCreate(true)}>
            {t("banks.new")}
          </Button>
        )}
      </div>

      <QuestionBankImportSection
        subjectId={subjectId}
        onImported={(bankId) => {
          openBank(bankId, false);
        }}
      />

      {showCreate && (
        <QuestionBankCreatePanel
          newName={newName}
          creating={createMutation.isPending}
          onNameChange={setNewName}
          onCreate={() => createMutation.mutate()}
          onCancel={() => {
            setShowCreate(false);
            setNewName("");
          }}
        />
      )}

      {!hasBanks && !showCreate ? (
        <QuestionBankEmptyState />
      ) : (
        <QuestionBankRows
          banks={banks as QuestionBankSummaryDto[]}
          page={page}
          totalPages={totalPages}
          totalItems={bankPage?.total}
          pageSize={PAGE_SIZE}
          renamingBankId={renamingBankId}
          renameValue={renameValue}
          renaming={renameMutation.isPending}
          exportingBankId={exportingBankId}
          loadingPdfBankId={loadingPdfBankId}
          onPageChange={setPage}
          onOpen={(bankId) => openBank(bankId, false)}
          onOpenWithNewQuestion={(bankId) => openBank(bankId, true)}
          onRenameStart={(bank) => {
            setRenamingBankId(bank.id);
            setRenameValue(bank.name);
          }}
          onRenameValueChange={setRenameValue}
          onRenameSubmit={(bankId) => renameMutation.mutate({ bankId, name: renameValue.trim() })}
          onRenameCancel={closeRename}
          onExport={(bankId, bankName) => {
            void handleExport(bankId, bankName);
          }}
          onPdfExport={(bankId, bankName) => {
            void handleOpenPdfDialog(bankId, bankName);
          }}
          onDelete={setDeletingBankId}
        />
      )}

      {deletingBankId !== null && (
        <ConfirmDialog
          title={t("banks.deleteBankTitle")}
          description={
            <span className="flex flex-col gap-3">
              <span>{t("banks.deleteBankWarning")}</span>
              {deleteSummary?.hasUnscoredAttempts && (
                <span className="flex flex-col gap-2">
                  <span style={{ color: "var(--color-warning, #fbbf24)" }}>
                    {t("banks.deleteBankUnscoredWarning", { count: deleteSummary.totalAttempts })}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Icon.Download size={12} />}
                    loading={exportingScores}
                    onClick={() => {
                      const name = banks.find((b) => b.id === deletingBankId)?.name ?? "";
                      void handleExportScores(deletingBankId, name);
                    }}
                  >
                    {t("banks.exportScores")}
                  </Button>
                </span>
              )}
            </span>
          }
          confirmLabel={t("banks.deleteBank")}
          onConfirm={() => deleteMutation.mutate(deletingBankId)}
          onCancel={() => setDeletingBankId(null)}
          loading={deleteMutation.isPending}
          danger
        />
      )}

      {pdfDialogBank && (
        <ExportQuestionBankPdfDialog
          bankName={pdfDialogBank.name}
          questions={pdfDialogBank.questions}
          loading={exportingPdf}
          onConfirm={(ids, title, includeAnswers) => void handlePdfExportConfirm(ids, title, includeAnswers)}
          onCancel={() => setPdfDialogBank(null)}
        />
      )}
    </div>
  );
}
