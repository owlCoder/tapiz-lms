// Panel for copying columns into the current sheet from another sheet the assistant can access.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, Copy, InfoBanner, Select, SidePanel, X } from "@tapizlabs/ui";
import { useMySubjects } from "../../../subjects";
import { useSheets } from "../../hooks/useSheetQueries";

interface CopyColumnsDialogProps {
  isOpen: boolean;
  currentSheetId: number;
  copying: boolean;
  onConfirm: (sourceSheetId: number) => void;
  onClose: () => void;
}

export function CopyColumnsDialog({ isOpen, currentSheetId, copying, onConfirm, onClose }: CopyColumnsDialogProps) {
  const { t } = useTranslation("scoresheet");
  const [sourceSubjectId, setSourceSubjectId] = useState<number | null>(null);
  const [sourceSheetId, setSourceSheetId] = useState<number | null>(null);

  const { data: subjects = [] } = useMySubjects();
  const { data: sheets = [] } = useSheets(sourceSubjectId);
  const selectableSheets = sheets.filter((s) => s.id !== currentSheetId);

  const handleSubjectChange = (value: string) => {
    setSourceSubjectId(value ? Number(value) : null);
    setSourceSheetId(null);
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("copyColumns.title")}
      subtitle={t("copyColumns.subtitle")}
      icon={<Copy size={18} className="text-primary-300" />}
      closeLabel={t("copyColumns.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            disabled={sourceSheetId === null || copying}
            loading={copying}
            icon={<Check size={14} />}
            onClick={() => sourceSheetId !== null && onConfirm(sourceSheetId)}
          >
            {t("copyColumns.confirm")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />} disabled={copying}>
            {t("copyColumns.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-txt-2">{t("copyColumns.subjectLabel")}</span>
          <Select
            className="input-field"
            value={sourceSubjectId !== null ? String(sourceSubjectId) : ""}
            onChange={(e) => handleSubjectChange(e.target.value)}
          >
            <option value="">{t("copyColumns.subjectPlaceholder")}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code}, {s.academicYear})</option>
            ))}
          </Select>
        </label>

        {sourceSubjectId !== null && (
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-txt-2">{t("copyColumns.sheetLabel")}</span>
            {selectableSheets.length === 0 ? (
              <p className="text-xs text-txt-3">{t("copyColumns.noSheets")}</p>
            ) : (
              <Select
                className="input-field"
                value={sourceSheetId !== null ? String(sourceSheetId) : ""}
                onChange={(e) => setSourceSheetId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">{t("copyColumns.sheetPlaceholder")}</option>
                {selectableSheets.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.academicYear})</option>
                ))}
              </Select>
            )}
          </label>
        )}

        <InfoBanner text={t("copyColumns.dedupeHint")} />
      </div>
    </SidePanel>
  );
}
