// Student page consolidating grades, attendance, and exam status across every enrolled subject.
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState, Skeleton, FileText, Button, Download, InfoBanner } from "@tapizlabs/ui";
import { useAuth } from "../../../features/auth";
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
    <div className="space-y-6 animate-fade-in-up">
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

      {isLoading && (
        <div className="space-y-6">
          <div className="card grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="bg-ink-100 rounded-xl p-3 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-12" />
              </div>
            ))}
          </div>
          {[0, 1].map((i) => (
            <div key={i} className="card space-y-3">
              <Skeleton className="h-4 w-36" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[0, 1].map((j) => (
                  <div key={j} className="bg-ink-100 rounded-xl p-3 space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-6 w-12" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && rows.length === 0 && (
        <EmptyState message={t("page.empty")} />
      )}

      {!isLoading && rows.length > 0 && (
        <div className="space-y-6">
          <TranscriptSummaryHeader summary={summary} />
          <div className="space-y-4">
            {rows.map((row) => (
              <TranscriptSubjectCard key={row.subjectId} row={row} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
