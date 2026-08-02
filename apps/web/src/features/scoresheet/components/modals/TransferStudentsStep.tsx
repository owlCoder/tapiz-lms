import { Badge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export interface PreviewCell {
  columnId: number;
  name: string;
  type: "text" | "number" | "formula";
  value: string;
  passThreshold: number | null;
}

export interface StudentPickerRow {
  studentId: number;
  studentName: string | null;
  indexNumber: string | null;
  hasExistingValue: boolean;
  preview: PreviewCell[];
}

interface TransferStudentsStepProps {
  studentRows: StudentPickerRow[];
  selectedIds: Set<number>;
  onToggleStudent: (id: number) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

const MAX_PREVIEW_PILLS = 4;

export function TransferStudentsStep({
  studentRows,
  selectedIds,
  onToggleStudent,
  onSelectAll,
  onDeselectAll,
}: TransferStudentsStepProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-txt-2">{t("transfer.studentsLabel")} ({selectedIds.size}/{studentRows.length})</p>
        <div className="flex gap-2">
          <button onClick={onSelectAll} className="text-xs text-primary-300 hover:underline transition-colors">{t("transfer.selectAll")}</button>
          <span className="text-txt-3">·</span>
          <button onClick={onDeselectAll} className="text-xs text-txt-2 hover:underline transition-colors">{t("transfer.deselectAll")}</button>
        </div>
      </div>

      {studentRows.some(r => r.preview.some(p => p.type === "text")) && (
        <p className="text-2xs text-txt-3">{t("transfer.previewTextHint")}</p>
      )}

      <div className="space-y-1">
        {studentRows.length === 0 ? (
          <p className="text-xs text-txt-3 py-2">{t("transfer.noStudents")}</p>
        ) : studentRows.map(r => {
          const shown = r.preview.slice(0, MAX_PREVIEW_PILLS);
          const extra = r.preview.length - shown.length;
          return (
            <label
              key={r.studentId}
              className="flex flex-col gap-1 px-2 py-1.5 rounded-lg hover:bg-ink-100 cursor-pointer select-none transition-colors"
            >
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.has(r.studentId)}
                  onChange={() => onToggleStudent(r.studentId)}
                  className="accent-primary-300"
                />
                <span className="flex-1 text-xs text-txt-1 truncate">
                  {r.studentName ?? `ID ${r.studentId}`}
                  {r.indexNumber && <span className="ml-1 text-txt-3">({r.indexNumber})</span>}
                </span>
                {r.hasExistingValue && (
                  <Badge variant="warning">{t("transfer.alreadyHasPoints")}</Badge>
                )}
              </span>
              {shown.length > 0 && (
                <span className="ml-7 flex flex-wrap items-center gap-1">
                  {shown.map(p => {
                    if (p.type === "text") {
                      return (
                        <span
                          key={p.columnId}
                          className="inline-flex items-center rounded-full border border-dashed border-txt-3 px-2 py-0.5 text-2xs text-txt-3 max-w-40 truncate"
                        >
                          {p.name}: {p.value}
                        </span>
                      );
                    }
                    const num = Number(p.value);
                    const isNum = !Number.isNaN(num);
                    const variant: "success" | "danger" | "muted" =
                      p.passThreshold == null || !isNum
                        ? "muted"
                        : num >= p.passThreshold
                          ? "success"
                          : "danger";
                    return (
                      <Badge key={p.columnId} variant={variant} className="max-w-40 truncate">
                        {p.name}: {p.value}
                      </Badge>
                    );
                  })}
                  {extra > 0 && (
                    <span className="text-2xs text-txt-3">{t("transfer.previewMoreCount", { count: extra })}</span>
                  )}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
