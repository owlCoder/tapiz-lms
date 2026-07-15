// Dialog for copying columns into the current sheet from another sheet the assistant can access.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, Copy, InfoBanner, X } from "@tapizlabs/ui";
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
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={t("copyColumns.title")}
      subtitle={t("copyColumns.subtitle")}
      icon={<Copy size={18} />}
      size="md"
    >
      <div className="space-y-3">
        <div>
          <label className="label">{t("copyColumns.subjectLabel")}</label>
          <select
            className="input-field w-full"
            value={sourceSubjectId !== null ? String(sourceSubjectId) : ""}
            onChange={(e) => handleSubjectChange(e.target.value)}
          >
            <option value="">{t("copyColumns.subjectPlaceholder")}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code}, {s.academicYear})</option>
            ))}
          </select>
        </div>

        {sourceSubjectId !== null && (
          <div>
            <label className="label">{t("copyColumns.sheetLabel")}</label>
            {selectableSheets.length === 0 ? (
              <p className="text-sm text-txt-3">{t("copyColumns.noSheets")}</p>
            ) : (
              <select
                className="input-field w-full"
                value={sourceSheetId !== null ? String(sourceSheetId) : ""}
                onChange={(e) => setSourceSheetId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">{t("copyColumns.sheetPlaceholder")}</option>
                {selectableSheets.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.academicYear})</option>
                ))}
              </select>
            )}
          </div>
        )}

        <InfoBanner text={t("copyColumns.dedupeHint")} />

        <div className="flex gap-2 pt-1">
          <Button
            variant="primary"
            className="flex-1"
            disabled={sourceSheetId === null || copying}
            loading={copying}
            icon={<Check size={14} />}
            onClick={() => sourceSheetId !== null && onConfirm(sourceSheetId)}
          >
            {t("copyColumns.confirm")}
          </Button>
          <Button variant="secondary" onClick={onClose} icon={<X size={14} />}>
            {t("copyColumns.cancel")}
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
