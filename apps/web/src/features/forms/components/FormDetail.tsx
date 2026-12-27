// The selected form: its responses, their statistics and everything that can be done with it.
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button, Edit, Eye, EyeOff, StatusBadge, Trash, Users } from "@tapizlabs/ui";
import { DetailPane } from "../../../shared/components/ui/DetailPane";
import { InspectorSection } from "../../../shared/components/ui/InspectorSection";
import { dateLocale } from "../../../utils/date";
import { Form } from "../models/Form";
import { FormResponsesData } from "../models/FormResponsesData";
import { formService } from "@tapizlabs/sdk/forms";
import { useAuth } from "../../../features/auth";
import { exportFormResponsesExcel, exportFormResponsesPdf } from "../hooks/useFormExport";
import { useToast } from "../../../shared/hooks/useToast";
import { DetailModal } from "./responses/DetailModal";
import { EmptyResponses } from "./responses/EmptyResponses";
import { ErrorState } from "./responses/ErrorState";
import { FormResponsesHeaderActions } from "./responses/FormResponsesHeaderActions";
import { ResponsesLoadingSkeleton } from "./responses/LoadingSkeleton";
import { ResponsesStats } from "./responses/ResponsesStats";
import { ResponsesTable } from "./responses/ResponsesTable";
import { FormResponseStatsView } from "./responses";

interface FormDetailProps {
  form: Form;
  onBack: () => void;
  onEdit: () => void;
  onShare: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}

export function FormDetail({ form, onBack, onEdit, onShare, onToggleActive, onDelete }: FormDetailProps) {
  const { t } = useTranslation("forms");
  const { user } = useAuth();
  const isOwner = form.assistantId === user?.sub;
  const canEdit = form.permission !== "view";
  const when = (iso: string) => new Date(iso).toLocaleString(dateLocale(), { dateStyle: "short", timeStyle: "short" });
  const [data, setData] = useState<FormResponsesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isResultsPublic, setIsResultsPublic] = useState(form.isResultsPublic);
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
    <>
      <DetailPane
        title={form.title}
        back={{ label: t("page.back"), onBack }}
        meta={(
          <>
            <StatusBadge variant={form.isActive ? "success" : "default"} label={form.isActive ? t("card.active") : t("card.inactive")} />
            {form.permission !== "owner" && <StatusBadge variant="info" label={form.permission === "edit" ? t("share.badgeEdit") : t("share.badgeView")} />}
            {data && <span>{t("card.responses", { count: responses.length })}</span>}
            {form.openAt && <span>{t("card.from")} {when(form.openAt)}</span>}
            {form.closeAt && <span>{t("card.to")} {when(form.closeAt)}</span>}
          </>
        )}
        actions={(
          <>
            {canEdit && <Button size="sm" icon={<Edit size={14} />} onClick={onEdit}>{t("card.btnEdit")}</Button>}
            {form.permission === "owner" && <Button size="sm" variant="secondary" icon={<Users size={14} />} onClick={onShare}>{t("share.btn")}</Button>}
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
              extraItems={[
                ...(canEdit ? [{ key: "toggle", label: form.isActive ? t("card.btnDeactivate") : t("card.btnActivate"), icon: form.isActive ? <EyeOff size={14} /> : <Eye size={14} />, onSelect: onToggleActive }] : []),
                ...(form.permission === "owner" ? [{ key: "delete", label: t("card.btnDelete"), icon: <Trash size={14} />, danger: true, onSelect: onDelete }] : []),
              ]}
            />
          </>
        )}
      >
        {form.description && <p className="max-w-prose text-sm whitespace-pre-line text-txt-2">{form.description}</p>}
        {loading && <ResponsesLoadingSkeleton />}
        {error && <ErrorState />}
        {!loading && !error && data && (responses.length === 0 ? (
          <EmptyResponses onCopyLink={copyLink} />
        ) : (
          <>
            <ResponsesStats responses={responses} questionsCount={questions.length} />
            <ResponsesTable
              responses={responses}
              questions={questions}
              onViewDetails={(idx) => { setDetailStartEditing(false); setDetailIdx(idx); }}
              onEditResponse={isOwner ? (idx) => { setDetailStartEditing(true); setDetailIdx(idx); } : undefined}
              onDeleteResponse={isOwner ? handleDeleteResponse : undefined}
            />
            <div className="-mx-4 border-t border-(--tapiz-card-border)">
              <InspectorSection title={t("publicResults.tabStats")} collapsible defaultOpen={false}>
                <FormResponseStatsView formId={form.id} />
              </InspectorSection>
            </div>
          </>
        ))}
      </DetailPane>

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
    </>
  );
}
