import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { bankService } from "../../services/knowledgeService";
import { useToast } from "../../../../shared/hooks/useToast";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import * as Icon from "../../../../shared/components/icons";
import { QuestionBankDetail } from "./QuestionBankDetail";
import { QuestionBankImportSection, ExportQuestionBankPdfDialog } from "./question-bank-list";
import { env } from "../../../../lib/env";
import type { QuestionDetailDto } from "../../models/QuestionBank";

interface Props {
  subjectId: number;
}

export function QuestionBankList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [openWithForm, setOpenWithForm] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [exportingBankId, setExportingBankId] = useState<number | null>(null);
  const [pdfDialogBank, setPdfDialogBank] = useState<{ id: number; name: string; questions: QuestionDetailDto[] } | null>(null);
  const [loadingPdfBankId, setLoadingPdfBankId] = useState<number | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [deletingBankId, setDeletingBankId] = useState<number | null>(null);
  const [renamingBankId, setRenamingBankId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const PAGE_SIZE = 10;
  const [pageState, setPageState] = useState<{ subjectId: number; page: number }>({ subjectId, page: 1 });
  const page = pageState.subjectId === subjectId ? pageState.page : 1;
  const setPage = (p: number) => setPageState({ subjectId, page: p });

  const { data: bankPage, isLoading } = useQuery({
    queryKey: [...qk.questionBanks(subjectId), page],
    queryFn: () => bankService.list(subjectId, page, PAGE_SIZE).then(r => r.data),
  });

  const banks = bankPage?.data ?? [];
  const totalPages = bankPage?.totalPages ?? 1;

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
      setRenamingBankId(null);
      setRenameValue("");
    },
    onError: () => showToast(t("banks.renameError"), false),
  });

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

  const toSafeFileName = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^\w\u0400-\u04ff-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  const handleExport = async (bankId: number, bankName: string) => {
    try {
      setExportingBankId(bankId);
      const [bankResponse, tagsResponse] = await Promise.all([
        bankService.get(bankId),
        bankService.listTags(bankId),
      ]);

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
      const selectedQuestions = pdfDialogBank.questions.filter((q) => selectedIds.includes(q.id));
      const response = await fetch(`${env.VITE_PDF_API_URL}/api/pdf/question-bank`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          exportedAt: new Date().toISOString(),
          includeAnswers,
          questions: selectedQuestions.map((q) => ({
            id: q.id,
            text: q.text,
            type: q.type,
            points: q.points,
            explanation: q.explanation,
            options: q.options.map((o) => ({ text: o.text, is_correct: o.is_correct })),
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

  if (isLoading) return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-28" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="flex items-center justify-between px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex gap-1.5"><Skeleton className="h-6 w-6" /><Skeleton className="h-6 w-6" /></div>
        </div>
      ))}
    </div>
  );

  if (selectedBankId) {
    const bank = banks.find(b => b.id === selectedBankId);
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
          setOpenWithForm(false);
          setSelectedBankId(bankId);
        }}
      />

      {showCreate && (
        <div
          className="p-4 space-y-3 animate-fade-in-up"
          style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
        >
          <div className="flex items-center gap-3 mb-1">
            <div
              className="flex items-center justify-center w-8 h-8 shrink-0"
              style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
            >
              <Icon.Book size={14} style={{ color: "var(--color-primary-300)" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{t("banks.formTitle")}</p>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--color-txt-3)" }}>{t("banks.nameLabel")}</label>
            <input
              autoFocus
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-sm outline-none"
              style={{
                background: "var(--color-ink-400)",
                border: "1px solid var(--color-border-hi)",
                color: "var(--color-txt-1)",
              }}
              placeholder={t("banks.namePlaceholder")}
              onKeyDown={e => e.key === "Enter" && newName.trim() && createMutation.mutate()}
            />
          </div>
          <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
            <Button
              icon={<Icon.Check size={13} />}
              size="sm"
              disabled={!newName.trim()}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {t("banks.create")}
            </Button>
            <Button variant="secondary" size="sm" icon={<Icon.X size={13} />} onClick={() => { setShowCreate(false); setNewName(""); }}>
              {t("banks.cancel")}
            </Button>
          </div>
        </div>
      )}

      {(bankPage?.total ?? 0) === 0 && !showCreate ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.Book size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("banks.empty")}</p>
        </div>
      ) : (
        <>
        <div className="space-y-2">
          {banks.map(bank => {
            const isRenaming = renamingBankId === bank.id;
            return (
              <div
                key={bank.id}
                className="flex items-center gap-3 px-4 py-3"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
              >
                <div
                  className="flex items-center justify-center w-9 h-9 shrink-0"
                  style={{ background: "rgba(94,231,255,0.06)", border: "1px solid rgba(94,231,255,0.12)" }}
                >
                  <Icon.Book size={15} style={{ color: "var(--color-primary-300)" }} />
                </div>

                {isRenaming ? (
                  <form
                    className="flex flex-1 min-w-0 items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (renameValue.trim()) renameMutation.mutate({ bankId: bank.id, name: renameValue.trim() });
                    }}
                  >
                    <input
                      autoFocus
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="h-8 flex-1 min-w-0 border border-border-hi bg-ink-200 px-2 text-sm text-txt-1 outline-none"
                      onKeyDown={(e) => { if (e.key === "Escape") { setRenamingBankId(null); setRenameValue(""); } }}
                    />
                    <Button size="sm" type="submit" icon={<Icon.Check size={12} />} disabled={!renameValue.trim()} loading={renameMutation.isPending}>
                      <span className="hidden sm:inline">{t("banks.renameSave")}</span>
                    </Button>
                    <Button size="sm" variant="secondary" type="button" icon={<Icon.X size={12} />} onClick={() => { setRenamingBankId(null); setRenameValue(""); }}>
                      <span className="hidden sm:inline">{t("banks.cancel")}</span>
                    </Button>
                  </form>
                ) : (
                  <button
                    className="flex-1 text-left min-w-0"
                    onClick={() => { setOpenWithForm(false); setSelectedBankId(bank.id); }}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>{bank.name}</span>
                      <button
                        className="shrink-0 p-0.5 opacity-60 hover:opacity-100 transition-opacity"
                        title={t("banks.rename")}
                        onClick={(e) => { e.stopPropagation(); setRenamingBankId(bank.id); setRenameValue(bank.name); }}
                      >
                        <Icon.Edit size={11} style={{ color: "var(--color-txt-3)" }} />
                      </button>
                    </span>
                    <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                      {t("banks.questions_other", { count: bank.questionCount })}
                    </p>
                  </button>
                )}

                {!isRenaming && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Icon.Eye size={12} />}
                      onClick={() => { setOpenWithForm(false); setSelectedBankId(bank.id); }}
                    >
                      <span className="hidden sm:inline">{t("banks.viewQuestions")}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Icon.Download size={12} />}
                      loading={exportingBankId === bank.id}
                      onClick={() => void handleExport(bank.id, bank.name)}
                    >
                      <span className="hidden lg:inline">{t("banks.export")}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Icon.Pdf size={12} />}
                      loading={loadingPdfBankId === bank.id}
                      onClick={() => void handleOpenPdfDialog(bank.id, bank.name)}
                    >
                      <span className="hidden lg:inline">{t("banks.pdfExport")}</span>
                    </Button>
                    <Button
                      size="sm"
                      icon={<Icon.Plus size={12} />}
                      onClick={() => { setOpenWithForm(true); setSelectedBankId(bank.id); }}
                    >
                      <span className="hidden sm:inline">{t("banks.newQuestion")}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<Icon.Trash size={12} />}
                      onClick={() => setDeletingBankId(bank.id)}
                    >
                      <span className="hidden sm:inline">{t("banks.deleteBank")}</span>
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={bankPage?.total} pageSize={PAGE_SIZE} />
        </>
      )}

      {deletingBankId !== null && (
        <ConfirmDialog
          title={t("banks.deleteBankTitle")}
          description={t("banks.deleteBankWarning")}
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
