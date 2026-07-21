// Student page consolidating grades, attendance, and exam status across every enrolled subject.
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Skeleton, FileText, Button, Download, InfoBanner } from "@tapizlabs/ui";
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

      {isLoading ? (
        <div className="space-y-5">
          <div className="grid gap-4 rounded-2xl border border-border/60 bg-ink-200 p-5 lg:grid-cols-[220px_repeat(3,minmax(0,1fr))]">
            <Skeleton className="h-28 rounded-2xl" />
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200">
                <div className="flex items-center gap-3 border-b border-border/45 p-5">
                  <Skeleton className="h-11 w-11 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 p-5">
                  <Skeleton className="h-24 rounded-2xl" />
                  <Skeleton className="h-24 rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : rows.length === 0 ? (
        <section className="relative isolate flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-ink-200 px-6 py-12 text-center shadow-sm">
          <FileText aria-hidden="true" className="absolute -bottom-12 -left-10 h-40 w-40 -rotate-12 text-primary-300 opacity-[0.06]" />
          <FileText aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rotate-12 text-primary-300 opacity-[0.07]" />
          <div className="relative z-10">
            <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
              <FileText size={27} />
            </span>
            <h3 className="text-lg font-semibold text-txt-1">{t("page.empty")}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-txt-3">{t("page.subtitle")}</p>
          </div>
        </section>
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
