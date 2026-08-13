import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { useToast } from "../../../../../shared/hooks/useToast";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { PublishFlashcardsPanel } from "../../../../flashcards";
import { BankTagsPanel } from "./BankTagsPanel";
import { QuestionBankDetail } from "./QuestionBankDetail";
import {
  QuestionBankCreatePanel,
  QuestionBankEmptyState,
  ExportQuestionBankPdfDialog,
  QuestionBankImportSection,
  QuestionBankLinkPanel,
  QuestionBankListSkeleton,
  QuestionBankRows,
  useQuestionBankExports,
} from "./question-bank-list";
import { env } from "../../../../../lib/env";
import { fetchAndDownloadExport } from "../../../../../lib/exportApi";
import type { QuestionBankSummaryDto, BankAttemptExportRowDto } from "../../../models/QuestionBank";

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
  const [selectedTagsBank, setSelectedTagsBank] = useState<QuestionBankSummaryDto | null>(null);
  // `tagsOpen` drives the slide animation; `selectedTagsBank` is retained during
  // the close animation so the panel stays mounted and animates out.
  const [tagsOpen, setTagsOpen] = useState(false);
  const openTagsBank = (bank: QuestionBankSummaryDto) => {
    setSelectedTagsBank(bank);
    setTagsOpen(true);
  };
  const [newName, setNewName] = useState("");
  const [deletingBankId, setDeletingBankId] = useState<number | null>(null);
  // Unlink shares the action menu's danger slot with Delete, which is fully confirmed, so it
  // gets its own confirmation rather than detaching a shared bank on a single click.
  const [unlinkTarget, setUnlinkTarget] = useState<QuestionBankSummaryDto | null>(null);
  const [renamingBankId, setRenamingBankId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [pageState, setPageState] = useState<{ subjectId: number; page: number }>({ subjectId, page: 1 });
  // Retains the last opened bank so the detail panel stays mounted (and animates
  // out) for one render after closing, instead of unmounting instantly.
  const [panelBank, setPanelBank] = useState<QuestionBankSummaryDto | null>(null);
  // Bank whose questions are being turned into a student-facing flashcard set.
  const [publishBank, setPublishBank] = useState<QuestionBankSummaryDto | null>(null);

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
    setPanelBank(banks.find((item) => item.id === bankId) ?? null);
  };

  const closeBankPanel = () => {
    setSelectedBankId(null);
    setOpenWithForm(false);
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
      await fetchAndDownloadExport(
        `${env.pdfApiUrl}/api/pdf/quiz-scores`,
        {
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
        },
        `poeni-banka-${bankId}.pdf`,
      );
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

  const unlinkMutation = useMutation({
    mutationFn: (bankId: number) => bankService.unlinkSubject(bankId, subjectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      showToast(t("banks.link.unlinkSuccess"), true);
    },
    onError: () => showToast(t("banks.link.unlinkError"), false),
  });

  if (isLoading) return <QuestionBankListSkeleton />;
  const selectedBank = selectedBankId ? banks.find((item) => item.id === selectedBankId) ?? null : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <QuestionBankCreatePanel
          newName={newName}
          creating={createMutation.isPending}
          onNameChange={setNewName}
          onCreate={() => createMutation.mutate()}
        />

        <QuestionBankImportSection
          subjectId={subjectId}
          onImported={(bankId) => {
            openBank(bankId, false);
          }}
        />

        <QuestionBankLinkPanel subjectId={subjectId} />
      </div>

      {!hasBanks ? (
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
          onOpenTags={(bank) => openTagsBank(bank)}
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
          onUnlink={(bankId) => setUnlinkTarget(banks.find((item) => item.id === bankId) ?? null)}
          onPublishFlashcards={setPublishBank}
        />
      )}

      {publishBank && (
        <PublishFlashcardsPanel
          // Keyed per bank so each open starts with a clean name/selection, instead of the
          // panel resetting its own state in an effect.
          key={publishBank.id}
          isOpen
          bankId={publishBank.id}
          bankName={publishBank.name}
          subjectId={subjectId}
          onClose={() => setPublishBank(null)}
          onPublished={() => {
            setPublishBank(null);
            showToast(t("banks.publishFlashcardsSuccess"), true);
          }}
        />
      )}

      {panelBank && (
        <QuestionBankDetail
          key={`${panelBank.id}-${openWithForm ? "new" : "view"}`}
          isOpen={selectedBank !== null}
          bankId={panelBank.id}
          bankName={panelBank.name}
          subjectId={subjectId}
          autoOpenForm={openWithForm}
          mode={openWithForm ? "new-question" : "questions"}
          onOpenTags={() => panelBank && openTagsBank(panelBank)}
          onClose={closeBankPanel}
        />
      )}

      {selectedTagsBank && (
        <SidePanel
          isOpen={tagsOpen}
          onClose={() => setTagsOpen(false)}
          title={selectedTagsBank.name}
          icon={<Icon.Book size={18} className="text-primary-300" />}
          closeLabel={t("banks.cancel")}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-ink-200 px-4 py-3">
              <p className="text-2xs font-semibold text-txt-4">{t("banks.tags.panelTitle")}</p>
              <p className="mt-1 text-sm text-txt-4">{selectedTagsBank.name}</p>
            </div>
            <BankTagsPanel bankId={selectedTagsBank.id} />
          </div>
        </SidePanel>
      )}

      {deletingBankId !== null && (
        <ConfirmDialog
          title={t("banks.deleteBankTitle")}
          description={
            <span className="flex flex-col gap-3">
              <span>{t("banks.deleteBankWarning")}</span>
              {deleteSummary?.hasUnscoredAttempts && (
                <span className="flex flex-col gap-2">
                  <span className="text-warn">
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

      {unlinkTarget && (
        <ConfirmDialog
          title={t("banks.link.unlinkConfirmTitle", { name: unlinkTarget.name })}
          description={t("banks.link.unlinkConfirmDescription")}
          confirmLabel={t("banks.link.unlinkConfirmAction")}
          onConfirm={() => { unlinkMutation.mutate(unlinkTarget.id); setUnlinkTarget(null); }}
          onCancel={() => setUnlinkTarget(null)}
          loading={unlinkMutation.isPending}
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
