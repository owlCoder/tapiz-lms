import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { bankService } from "@tapizlabs/sdk/knowledge";
import { useToast } from "../../../../../shared/hooks/useToast";
import { BaseModal, Book, BookOpen, Button, ConfirmDialog, Download, EmptyState, FileUpload, Link2, Plus, StatusBadge } from "@tapizlabs/ui";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import { ListDetail } from "../../../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { PublishFlashcardsPanel } from "../../../../flashcards";
import { BankTagsPanel } from "./BankTagsPanel";
import { QuestionBankDetail } from "./QuestionBankDetail";
import { BankNameDialog } from "./question-bank-list/BankNameDialog";
import { ImportBankDialog } from "./question-bank-list/ImportBankDialog";
import { LinkBankDialog } from "./question-bank-list/LinkBankDialog";
import { ExportQuestionBankPdfDialog, useQuestionBankExports } from "./question-bank-list";
import { env } from "../../../../../lib/env";
import { fetchAndDownloadExport } from "../../../../../lib/exportApi";
import type { QuestionBankSummaryDto, BankAttemptExportRowDto } from "../../../models/QuestionBank";

interface Props {
  subjectId: number;
}

const PAGE_SIZE = 10;

export function QuestionBankWorkspace({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const { showToast } = useToast();

  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [tagsBank, setTagsBank] = useState<QuestionBankSummaryDto | null>(null);
  const [dialog, setDialog] = useState<"new" | "import" | "link" | null>(null);
  const [deletingBankId, setDeletingBankId] = useState<number | null>(null);
  // Unlink shares the action menu's danger slot with Delete, which is fully confirmed, so it
  // gets its own confirmation rather than detaching a shared bank on a single click.
  const [unlinkTarget, setUnlinkTarget] = useState<QuestionBankSummaryDto | null>(null);
  const [renamingBank, setRenamingBank] = useState<QuestionBankSummaryDto | null>(null);
  const [pageState, setPageState] = useState<{ subjectId: number; page: number }>({ subjectId, page: 1 });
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

  const { data: bankPage, isLoading } = useQuery({
    queryKey: [...qk.questionBanks(subjectId), page],
    queryFn: () => bankService.list(subjectId, page, PAGE_SIZE).then((response) => response.data),
  });

  const banks = bankPage?.data ?? [];
  const totalPages = bankPage?.totalPages ?? 1;
  const hasBanks = (bankPage?.total ?? 0) > 0;

  const createMutation = useMutation({
    mutationFn: (name: string) => bankService.create(subjectId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      setDialog(null);
    },
    onError: () => showToast(t("banks.createError"), false),
  });

  const renameMutation = useMutation({
    mutationFn: ({ bankId, name }: { bankId: number; name: string }) => bankService.update(bankId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBanks(subjectId) });
      showToast(t("banks.renameSuccess"), true);
      setRenamingBank(null);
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
      setSelectedBankId(null);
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
      setSelectedBankId(null);
    },
    onError: () => showToast(t("banks.link.unlinkError"), false),
  });

  const bankList = banks as QuestionBankSummaryDto[];
  // On a wide screen the first bank is open from the start.
  const shown = bankList.find((bank) => bank.id === selectedBankId) ?? bankList[0] ?? null;

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("tabs.banks")}>
        <Button variant="secondary" icon={<FileUpload size={15} />} onClick={() => setDialog("import")}>{t("banks.importShort")}</Button>
        <Button variant="secondary" icon={<Link2 size={15} />} onClick={() => setDialog("link")}>{t("banks.linkShort")}</Button>
        <Button icon={<Plus size={15} />} onClick={() => setDialog("new")}>{t("banks.formTitle")}</Button>
      </ScreenTitle>

      {isLoading ? <PageLoadingState /> : !hasBanks || !shown ? (
        <EmptyState icon={<BookOpen />} title={t("banks.empty")} description={t("banks.emptyBody")} />
      ) : (
        <ListDetail
          chosen={selectedBankId !== null}
          list={(
            <SelectList
              items={bankList.map((bank) => ({
                id: bank.id,
                title: bank.name,
                meta: t("banks.questions", { count: bank.questionCount }),
                badge: bank.isLinked ? <StatusBadge variant="info" label={t("banks.link.linkedBadge")} /> : undefined,
              }))}
              selectedId={shown.id}
              onSelect={setSelectedBankId}
              search={totalPages === 1 ? { placeholder: t("banks.search"), noMatches: t("banks.noMatches") } : undefined}
              footer={totalPages > 1 ? <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={bankPage?.total} pageSize={PAGE_SIZE} /> : undefined}
            />
          )}
          detail={(
            <QuestionBankDetail
              key={shown.id}
              bank={shown}
              subjectId={subjectId}
              exporting={exportingBankId === shown.id}
              loadingPdf={loadingPdfBankId === shown.id}
              onBack={() => setSelectedBankId(null)}
              onOpenTags={() => setTagsBank(shown)}
              onRename={() => setRenamingBank(shown)}
              onExport={() => void handleExport(shown.id, shown.name)}
              onPdfExport={() => void handleOpenPdfDialog(shown.id, shown.name)}
              onDelete={() => setDeletingBankId(shown.id)}
              onUnlink={() => setUnlinkTarget(shown)}
              onPublishFlashcards={() => setPublishBank(shown)}
            />
          )}
        />
      )}

      {dialog === "new" && (
        <BankNameDialog title={t("banks.formTitle")} confirmLabel={t("banks.create")} loading={createMutation.isPending} onSubmit={(name) => createMutation.mutate(name)} onClose={() => setDialog(null)} />
      )}
      {dialog === "import" && (
        <ImportBankDialog subjectId={subjectId} onImported={setSelectedBankId} onClose={() => setDialog(null)} />
      )}
      {dialog === "link" && <LinkBankDialog subjectId={subjectId} onClose={() => setDialog(null)} />}
      {renamingBank && (
        <BankNameDialog
          title={t("banks.rename")}
          initialName={renamingBank.name}
          confirmLabel={t("banks.saveQuestion")}
          loading={renameMutation.isPending}
          onSubmit={(name) => renameMutation.mutate({ bankId: renamingBank.id, name })}
          onClose={() => setRenamingBank(null)}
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

      {tagsBank && (
        <BaseModal isOpen onClose={() => setTagsBank(null)} size="md" icon={<Book size={18} />} title={t("banks.tags.panelTitle")} subtitle={tagsBank.name}>
          <BankTagsPanel bankId={tagsBank.id} />
        </BaseModal>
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
                    icon={<Download size={15} />}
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
