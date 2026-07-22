// Full responses panel with stats, table, and export actions.
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { SidePanel } from "@tapizlabs/ui";
import { Form } from "../models/Form";
import { FormResponsesData } from "../models/FormResponsesData";
import { formService } from "@tapizlabs/sdk/forms";
import { useAuth } from "../../../features/auth";
import { exportFormResponsesExcel, exportFormResponsesPdf } from "../hooks/useFormExport";
import { useToast } from "../../../shared/hooks/useToast";
import { Table, BarChart, FormIcon } from "@tapizlabs/ui";
import { DetailModal } from "./responses/DetailModal";
import { EmptyResponses } from "./responses/EmptyResponses";
import { ErrorState } from "./responses/ErrorState";
import { FormResponsesHeaderActions } from "./responses/FormResponsesHeaderActions";
import { ResponsesLoadingSkeleton } from "./responses/LoadingSkeleton";
import { ResponsesStats } from "./responses/ResponsesStats";
import { ResponsesTable } from "./responses/ResponsesTable";
import { FormResponseStatsView } from "./responses";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../shared/components/ui/segmentedTabStyles";

interface Props {
  /** Controls the SidePanel open/close (drives the slide animation). */
  isOpen: boolean;
  form: Form;
  onBack: () => void;
}

export function FormResponsesView({ isOpen, form, onBack }: Props) {
  const { t } = useTranslation("forms");
  const { user } = useAuth();
  const isOwner = form.assistantId === user?.sub;
  const [data, setData] = useState<FormResponsesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isResultsPublic, setIsResultsPublic] = useState(form.isResultsPublic);
  const [activeTab, setActiveTab] = useState<"tabela" | "statistika">("tabela");
  const [detailIdx, setDetailIdx] = useState<number | null>(null);
  const [detailStartEditing, setDetailStartEditing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    formService.getResponses(form.id)
      .then(r => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [form.id]);

  const handleUpdateResponse = async (responseId: number, answers: Record<string, string | string[]>) => {
    await formService.updateResponse(form.id, responseId, answers);
    setData(prev => prev ? {
      ...prev,
      responses: prev.responses.map(r => r.id === responseId ? { ...r, answers } : r),
    } : prev);
    showToast(t("responses.toastUpdated"), true);
  };

  const handleDeleteResponse = async (responseId: number) => {
    try {
      await formService.deleteResponse(form.id, responseId);
      setData(prev => prev ? {
        ...prev,
        responses: prev.responses.filter(r => r.id !== responseId),
      } : prev);
      if (detailIdx !== null) setDetailIdx(null);
      showToast(t("responses.toastDeleted"), true);
    } catch {
      showToast(t("responses.toastDeleteError"), false);
    }
  };

  const copyLink = () => {
    const url = `${window.location.origin}/forms/${form.publicToken}`;
    navigator.clipboard.writeText(url);
    showToast(t("responses.toastLinkCopied"), true);
  };

  const copyResultsLink = () => {
    const url = `${window.location.origin}/forms/${form.publicToken}/results`;
    navigator.clipboard.writeText(url);
    showToast(t("publicResults.linkCopied"), true);
  };

  const handleToggleResultsPublic = async () => {
    const next = !isResultsPublic;
    try {
      await formService.setResultsPublic(form.id, next);
      setIsResultsPublic(next);
      showToast(next ? t("publicResults.shareToast") : t("publicResults.unshareToast"), true);
    } catch {
      showToast(t("publicResults.toggleError"), false);
    }
  };

  const handleExportExcel = async () => {
    if (!data) return;
    setExportingExcel(true);
    try {
      await exportFormResponsesExcel(form.title, data);
      showToast(t("responses.toastExcelOk"), true);
    } catch {
      showToast(t("responses.toastExcelError"), false);
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!data) return;
    setExportingPdf(true);
    try {
      await exportFormResponsesPdf(form.title, data);
      showToast(t("responses.toastPdfOk"), true);
    } catch {
      showToast(t("responses.toastPdfError"), false);
    } finally {
      setExportingPdf(false);
    }
  };

  const responses = data?.responses ?? [];
  const questions = data?.questions ?? [];

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onBack}
      title={form.title}
      subtitle={t("responses.subtitle", { count: data?.responses.length ?? "..." })}
      width="xl"
      icon={<FormIcon size={18} className="text-primary-300" />}
      closeLabel={t("back")}
    >
      {detailIdx !== null && data && (
        <DetailModal
          key={`${detailIdx}-${detailStartEditing}`}
          response={responses[detailIdx]}
          questions={questions}
          index={detailIdx}
          isOwner={isOwner}
          defaultEditing={detailStartEditing}
          onClose={() => { setDetailIdx(null); setDetailStartEditing(false); }}
          onPrev={detailIdx > 0 ? () => setDetailIdx(i => i! - 1) : null}
          onNext={detailIdx < responses.length - 1 ? () => setDetailIdx(i => i! + 1) : null}
          onSave={isOwner ? handleUpdateResponse : undefined}
        />
      )}

      <div className="sidepanel-theme-forms space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/55 bg-ink-100/48 p-3">
          <div className={segmentedTabContainerClass}>
            {(["tabela", "statistika"] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={segmentedTabButtonClass({ active: activeTab === tab })}
              >
                {tab === "tabela" ? (
                  <>
                    <span className={segmentedTabIconClass(activeTab === tab)}>
                      <Table size={13} />
                    </span>
                    {t("publicResults.tabTable")}
                  </>
                ) : (
                  <>
                    <span className={segmentedTabIconClass(activeTab === tab)}>
                      <BarChart size={13} />
                    </span>
                    {t("publicResults.tabStats")}
                  </>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <FormResponsesHeaderActions
              onCopyLink={copyLink}
              onCopyResultsLink={copyResultsLink}
              onToggleResultsPublic={() => void handleToggleResultsPublic()}
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              hasResponses={!!data && data.responses.length > 0}
              isResultsPublic={isResultsPublic}
              exportingExcel={exportingExcel}
              exportingPdf={exportingPdf}
            />
          </div>
        </div>

        {activeTab === "tabela" && (
          <>
            {loading && <ResponsesLoadingSkeleton />}
            {error && <ErrorState />}
            {!loading && !error && data && (
              <>
                {responses.length === 0 ? (
                  <EmptyResponses onCopyLink={copyLink} />
                ) : (
                  <>
                    <div className="overflow-hidden rounded-2xl border border-border/55 bg-ink-100/38 shadow-[0_18px_46px_rgba(0,0,0,0.08)]">
                      <ResponsesTable
                        responses={responses}
                        questions={questions}
                        onViewDetails={(idx) => { setDetailStartEditing(false); setDetailIdx(idx); }}
                        onEditResponse={isOwner ? (idx) => { setDetailStartEditing(true); setDetailIdx(idx); } : undefined}
                        onDeleteResponse={isOwner ? handleDeleteResponse : undefined}
                      />
                    </div>
                    <ResponsesStats responses={responses} questionsCount={questions.length} />
                  </>
                )}
              </>
            )}
          </>
        )}

        {activeTab === "statistika" && (
          <FormResponseStatsView formId={form.id} />
        )}
      </div>
    </SidePanel>
  );
}

