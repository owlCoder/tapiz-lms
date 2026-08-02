// Student page consolidating grades, attendance, and exam status across every enrolled subject.
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState, FileText, Button, Download, InfoBanner } from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import {
  useTranscriptData,
  useTranscriptPdfExport,
  TranscriptSummaryHeader,
  TranscriptSubjectCard,
} from "../../../features/transcript";

export default function TranscriptPage() {
  const { t } = useTranslation("transcript");
  const { user } = useAuth();
  const { rows, summary, isLoading } = useTranscriptData();
  const { exportTranscript, exporting } = useTranscriptPdfExport();

  const handleExport = () => {
    const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
    void exportTranscript({ name: name || "Student" }, rows);
  };

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6 animate-fade-in-up">
      <PageHeader
        icon={<FileText size={18} />}
        title={t("page.title")}
        subtitle={isLoading ? "" : t("page.subtitle")}
        actions={
          !isLoading && rows.length > 0 ? (
            <Button variant="primary" size="sm" icon={<Download size={14} />} onClick={handleExport} loading={exporting}>
              {t("export.button")}
            </Button>
          ) : undefined
        }
      />

      <InfoBanner text={t("page.info")} />

      {isLoading ? (
        <PageLoadingState />
      ) : rows.length === 0 ? (
        <EmptyState
          glyph="grades"
          icon={<FileText size={24} />}
          title={t("page.empty")}
          description={t("page.subtitle")}
          size="large"
        />
      ) : (
        <div className="space-y-6">
          <TranscriptSummaryHeader summary={summary} />
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((row) => (
              <TranscriptSubjectCard key={row.subjectId} row={row} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
