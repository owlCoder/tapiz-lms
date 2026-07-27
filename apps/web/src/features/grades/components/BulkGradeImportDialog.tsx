// Container dialog: assistant uploads a CSV, previews validated rows, then commits grades.
// Stays mounted (parent passes isOpen) for the close animation; transient file/column/
// mutation state is reset on open.
import { useRef, useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Column } from "../../../shared/models/Column";
import { Check, Eye, FileUpload, Info, Lock, Select, X } from "@tapizlabs/ui";
import { Button, InfoBanner } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { useBulkGradeImport } from "../hooks/useBulkGradeImport";
import { BulkGradeImportPreviewTable } from "./BulkGradeImportPreviewTable";

interface BulkGradeImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sheetId: number;
  /** Number-type columns of the sheet the grades can be imported into. */
  columns: Column[];
}

export function BulkGradeImportDialog({ isOpen, onClose, sheetId, columns }: BulkGradeImportDialogProps) {
  const { t } = useNamespace("scoresheet");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [columnId, setColumnId] = useState<number | null>(columns[0]?.id ?? null);

  const { preview, previewResult, isPreviewing, commit, commitResult, isCommitting, reset } =
    useBulkGradeImport();

  // Reset on open (the panel stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setFile(null);
      setColumnId(columns[0]?.id ?? null);
      reset();
    }
  }

  const handlePreview = () => {
    if (!file || columnId == null) return;
    preview({ file, sheetId, columnId });
  };

  const handleCommit = () => {
    if (!previewResult) return;
    commit({ sheetId, columnId: previewResult.columnId, rows: previewResult.rows });
  };

  const canPreview = !!file && columnId != null && !isPreviewing;
  const canCommit = !!previewResult && previewResult.okCount > 0 && !isCommitting && !commitResult;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      icon={<FileUpload size={18} className="text-primary-300" />}
      title={t("bulkImport.title")}
      subtitle={t("bulkImport.subtitle")}
      closeLabel={t("bulkImport.cancel")}
      footer={
        <div className="flex gap-2">
          {!commitResult && (
            <Button
              variant="primary"
              fullWidth
              icon={<Lock size={13} />}
              onClick={handleCommit}
              disabled={!canCommit}
              loading={isCommitting}
            >
              {t("bulkImport.commit", { count: previewResult?.okCount ?? 0 })}
            </Button>
          )}
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onClose}>
            {commitResult ? t("bulkImport.close") : t("bulkImport.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <InfoBanner text={t("bulkImport.formatHint")} />
        <pre className="rounded border border-border bg-ink-300 px-3 py-2 text-xs text-txt-2 leading-5 select-all overflow-x-auto">
{`indexNumber,value\nPR 1/2024,18\nPR 2/2024,12`}
        </pre>

        {/* Column selection (only when more than one number column is available). */}
        {columns.length > 1 && (
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-txt-4">
              {t("bulkImport.columnLabel")}
            </span>
            <Select
              value={columnId ?? ""}
              onChange={(e) => setColumnId(Number(e.target.value))}
              className="rounded-sm h-9 w-full border border-border-hi bg-ink-200 px-3 text-sm text-txt-1 outline-none"
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        {columns.length === 1 && (
          <p className="text-xs text-txt-3">
            {t("bulkImport.targetColumn", { name: columns[0].name })}
          </p>
        )}

        {/* File picker + preview trigger. */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<FileUpload size={13} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t("bulkImport.chooseFile")}
          </Button>
          <span className="text-xs text-txt-3 truncate">
            {file ? file.name : t("bulkImport.noFile")}
          </span>
          <Button
            variant="primary"
            size="sm"
            icon={<Eye size={13} />}
            onClick={handlePreview}
            disabled={!canPreview}
            loading={isPreviewing}
            className="ml-auto"
          >
            {t("bulkImport.preview")}
          </Button>
        </div>

        {columns.length === 0 && (
          <p className="text-xs text-warn">{t("bulkImport.noColumns")}</p>
        )}

        {/* Preview summary + table. */}
        {previewResult && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold text-txt-1">
                {t("bulkImport.summary.column", { name: previewResult.columnName })}
              </span>
              <span className="text-txt-3">
                {t("bulkImport.summary.total", { count: previewResult.totalRows })}
              </span>
              <span className="inline-flex items-center gap-1 text-good">
                <Check size={12} />
                {t("bulkImport.summary.ok", { count: previewResult.okCount })}
              </span>
              <span className="inline-flex items-center gap-1 text-warn">
                <Info size={12} />
                {t("bulkImport.summary.errors", { count: previewResult.errorCount })}
              </span>
            </div>

            <BulkGradeImportPreviewTable rows={previewResult.rows} />
          </div>
        )}

        {/* Commit result. */}
        {commitResult && (
          <div className="rounded-lg space-y-2 border border-border-hi bg-ink-300 p-3 text-xs">
            <p className="inline-flex items-center gap-1 font-semibold text-good">
              <Check size={13} />
              {t("bulkImport.result.applied", { count: commitResult.applied })}
            </p>
            <p className="text-txt-3">
              {t("bulkImport.result.skipped", { count: commitResult.skipped })}
            </p>
            {commitResult.errors.length > 0 && (
              <ul className="space-y-0.5">
                {commitResult.errors.map((err) => (
                  <li key={err.studentIdentifier} className="inline-flex items-center gap-1 text-warn">
                    <Info size={12} />
                    <span className="font-mono">{err.studentIdentifier}</span>: {t(`bulkImport.errorCodes.${err.errorCode}`, err.errorParams)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </SidePanel>
  );
}

