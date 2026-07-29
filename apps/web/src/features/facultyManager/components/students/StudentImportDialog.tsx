// Container dialog: a faculty manager uploads a roster CSV, reviews the dry run, then commits.
// Stays mounted (parent passes isOpen) for the close animation; transient state resets on open.
import { useRef, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Check, Eye, FileUpload, Info, UserCheck, X } from "@tapizlabs/ui";
import { Button, InfoBanner, SidePanel } from "@tapizlabs/ui";
import { useStudentImport } from "../../hooks/useStudentImport";
import { StudentImportPreviewTable } from "./StudentImportPreviewTable";

interface StudentImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const SAMPLE_CSV = "firstName,lastName,email,smer,indexNumber,enrollmentYear,grupa";

export function StudentImportDialog({ isOpen, onClose }: StudentImportDialogProps) {
  const { t } = useNamespace("admin");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  /*
   * The file's text is held rather than the File handle: commit re-sends the same CSV so the
   * server can re-validate it, and re-reading the handle later risks a file the user has since
   * changed on disk being committed under a preview they never saw.
   */
  const [csv, setCsv] = useState<string | null>(null);

  const { preview, previewResult, isPreviewing, commit, commitResult, isCommitting, reset } =
    useStudentImport();

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setFileName(null);
      setCsv(null);
      reset();
    }
  }

  const handleFile = async (file: File | null) => {
    if (!file) {
      setFileName(null);
      setCsv(null);
      return;
    }
    setFileName(file.name);
    setCsv(await file.text());
    reset();
  };

  const canPreview = !!csv && !isPreviewing;
  const canCommit =
    !!csv && !!previewResult && previewResult.createCount > 0 && !isCommitting && !commitResult;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      icon={<FileUpload size={18} className="text-primary-300" />}
      title={t("fm.students.import.title")}
      subtitle={t("fm.students.import.subtitle")}
      closeLabel={t("fm.students.import.cancel")}
      footer={
        <div className="flex gap-2">
          {!commitResult && (
            <Button
              variant="primary"
              fullWidth
              icon={<UserCheck size={13} />}
              onClick={() => csv && commit(csv)}
              disabled={!canCommit}
              loading={isCommitting}
            >
              {t("fm.students.import.commit", { count: previewResult?.createCount ?? 0 })}
            </Button>
          )}
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onClose}>
            {commitResult ? t("fm.students.import.close") : t("fm.students.import.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <InfoBanner text={t("fm.students.import.formatHint")} />
        <pre className="rounded border border-border bg-ink-300 px-3 py-2 text-xs text-txt-2 leading-5 select-all overflow-x-auto">
          {SAMPLE_CSV}
        </pre>
        <p className="text-xs-plus text-txt-3">{t("fm.students.import.passwordHint")}</p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<FileUpload size={13} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t("fm.students.import.chooseFile")}
          </Button>
          <span className="text-xs text-txt-3 truncate">
            {fileName ?? t("fm.students.import.noFile")}
          </span>
          <Button
            variant="primary"
            size="sm"
            icon={<Eye size={13} />}
            onClick={() => csv && preview(csv)}
            disabled={!canPreview}
            loading={isPreviewing}
            className="ml-auto"
          >
            {t("fm.students.import.preview")}
          </Button>
        </div>

        {previewResult && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-txt-3">
                {t("fm.students.import.summary.total", { count: previewResult.totalRows })}
              </span>
              <span className="inline-flex items-center gap-1 text-good">
                <Check size={12} />
                {t("fm.students.import.summary.create", { count: previewResult.createCount })}
              </span>
              <span className="inline-flex items-center gap-1 text-txt-3">
                <Info size={12} />
                {t("fm.students.import.summary.conflicts", { count: previewResult.conflictCount })}
              </span>
              <span className="inline-flex items-center gap-1 text-warn">
                <Info size={12} />
                {t("fm.students.import.summary.errors", { count: previewResult.errorCount })}
              </span>
            </div>

            <StudentImportPreviewTable rows={previewResult.rows} />
          </div>
        )}

        {commitResult && (
          <div className="rounded-lg space-y-2 border border-border-hi bg-ink-300 p-3 text-xs">
            <p className="inline-flex items-center gap-1 font-semibold text-good">
              <Check size={13} />
              {t("fm.students.import.result.created", { count: commitResult.created })}
            </p>
            <p className="text-txt-3">
              {t("fm.students.import.result.skipped", { count: commitResult.skipped })}
            </p>
            {/* Delivery is reported separately: the accounts exist regardless of whether the
                credentials mail went out, and a student who never got it can still reset. */}
            <p className="text-txt-3">
              {t("fm.students.import.result.emailsSent", { count: commitResult.emailsSent })}
            </p>
            {commitResult.emailsFailed > 0 && (
              <p className="inline-flex items-center gap-1 text-warn">
                <Info size={12} />
                {t("fm.students.import.result.emailsFailed", { count: commitResult.emailsFailed })}
              </p>
            )}
          </div>
        )}
      </div>
    </SidePanel>
  );
}
