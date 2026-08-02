import { ArrowRight, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Column } from "../../../../shared/models/Column";
import type { SheetFull } from "../../../../shared/models/SheetFull";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";

export interface SheetOption {
  sheet: SheetSummary;
  subjectName: string;
  subjectCode: string;
}

interface TransferSourceStepProps {
  sourceId: number | "";
  sourceSheet: SheetFull | null;
  allOptions: SheetOption[];
  loadingAll: boolean;
  loadingSrc: boolean;
  sourceColumns: Column[];
  targetColumns: Column[];
  mapping: Record<number, number>;
  onSourceChange: (id: number) => void;
  onMappingChange: (sourceColumnId: number, targetColumnId: number) => void;
}

export function TransferSourceStep({
  sourceId,
  sourceSheet,
  allOptions,
  loadingAll,
  loadingSrc,
  sourceColumns,
  targetColumns,
  mapping,
  onSourceChange,
  onMappingChange,
}: TransferSourceStepProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-medium text-txt-2 mb-1.5">{t("transfer.sourceLabel")}</label>
        {loadingAll ? (
          <PageLoadingState size="compact" />
        ) : (
          <Select
            className="input-field"
            value={sourceId}
            onChange={e => onSourceChange(Number(e.target.value))}
          >
            <option value="">{t("transfer.selectSource")}</option>
            {allOptions.map(o => (
              <option key={o.sheet.id} value={o.sheet.id}>
                [{o.subjectCode}] {o.subjectName} - {o.sheet.name} ({o.sheet.academicYear})
              </option>
            ))}
          </Select>
        )}
      </div>

      {loadingSrc && <PageLoadingState size="compact" />}

      {sourceSheet && !loadingSrc && (
        <div>
          <p className="text-xs font-medium text-txt-2 mb-2">{t("transfer.mappingLabel")}</p>
          {sourceColumns.length === 0 && <p className="text-xs text-txt-3">{t("transfer.noNumericCols")}</p>}
          <div className="space-y-2">
            {sourceColumns.map(sourceColumn => (
              <div key={sourceColumn.id} className="flex items-center gap-2">
                <div className="flex-1 min-w-0 text-xs bg-ink-100 border border-border rounded px-2 py-1.5 truncate">
                  {sourceColumn.name}
                </div>
                <ArrowRight size={16} className="text-txt-3 shrink-0" />
                <Select
                  className="flex-1 min-w-0 input-field text-xs py-1.5"
                  value={mapping[sourceColumn.id] ?? ""}
                  onChange={e => onMappingChange(sourceColumn.id, Number(e.target.value))}
                >
                  <option value="">{t("transfer.skipCol")}</option>
                  {targetColumns.map(targetColumn => (
                    <option key={targetColumn.id} value={targetColumn.id}>{targetColumn.name}</option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
