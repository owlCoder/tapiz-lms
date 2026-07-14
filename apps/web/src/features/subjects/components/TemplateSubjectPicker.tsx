import { useTranslation } from "react-i18next";
import { Combobox } from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";

interface TemplateSubjectPickerProps {
  subjects: Subject[];
  templateSubjectId: number | null;
  onPick: (subject: Subject | null) => void;
}

export function TemplateSubjectPicker({ subjects, templateSubjectId, onPick }: TemplateSubjectPickerProps) {
  const { t } = useTranslation("subjects");

  return (
    <div>
      <label className="label">{t("form.templateLabel")}</label>
      <Combobox
        options={subjects.map((s) => ({ value: String(s.id), label: `${s.name} (${s.code}, ${s.academicYear})` }))}
        placeholder={t("form.templatePlaceholder")}
        value={templateSubjectId !== null ? String(templateSubjectId) : ""}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : null;
          onPick(id !== null ? subjects.find((s) => s.id === id) ?? null : null);
        }}
      />
      <p className="mt-1 text-xs text-txt-4">{t("form.templateHint")}</p>
    </div>
  );
}
