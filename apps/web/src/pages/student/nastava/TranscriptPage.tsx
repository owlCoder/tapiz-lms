// Student page consolidating grades, attendance, and exam status across every enrolled subject.
import { useTranslation } from "react-i18next";
import { Button, Download, EmptyState, FileText } from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { useTranscriptData, useTranscriptPdfExport, TranscriptSheet } from "../../../features/transcript";

export default function TranscriptPage() {
  const { t } = useTranslation("transcript");
  const { user } = useAuth();
  const { rows, summary, isLoading } = useTranscriptData();
  const { exportTranscript, exporting } = useTranscriptPdfExport();

  const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
  return (
    <div className="w-full space-y-4 animate-fade-in-up">
      <ScreenTitle title={t("page.title")}>
        {!isLoading && rows.length > 0 && (
          <Button variant="primary" size="sm" icon={<Download size={14} />} onClick={() => { void exportTranscript(); }} loading={exporting}>
            {t("export.button")}
          </Button>
        )}
      </ScreenTitle>

      {isLoading ? (
        <PageLoadingState />
      ) : rows.length === 0 ? (
        <EmptyState icon={<FileText size={24} />} title={t("page.empty")} description={t("page.info")} />
      ) : (
        <TranscriptSheet studentName={name} rows={rows} summary={summary} />
      )}
    </div>
  );
}
