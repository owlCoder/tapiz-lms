import { useTranslation } from "react-i18next";
import { Input, Select, Textarea } from "@stative/ui";
import { useMySubjects } from "../../subjects";
import { latestYears } from "../../../shared/models/courses";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

export interface FormBasics {
  title: string;
  description: string;
  subjectId: number | null;
  openAt: string;
  closeAt: string;
}

interface FormBasicsFieldsProps {
  value: FormBasics;
  onChange: (patch: Partial<FormBasics>) => void;
  /** The subject of a saved form cannot be changed. */
  subjectLocked: boolean;
}

const LABEL = "text-xs font-semibold text-txt-3";

export function FormBasicsFields({ value, onChange, subjectLocked }: FormBasicsFieldsProps) {
  const { t } = useTranslation("forms");
  const { data: subjects = [] } = useMySubjects();

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>{t("builder.titleLabel")}</span>
        <Input placeholder={t("builder.titlePlaceholder")} value={value.title} onChange={(e) => onChange({ title: e.target.value })} required />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>{t("builder.descLabel")}</span>
        <Textarea rows={2} placeholder={t("builder.descPlaceholder")} value={value.description} onChange={(e) => onChange({ description: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>{t("builder.subjectLabel")}</span>
        <Select value={value.subjectId ?? ""} disabled={subjectLocked} onChange={(e) => onChange({ subjectId: Number(e.target.value) || null })}>
          <option value="">{t("builder.subjectNone")}</option>
          {latestYears(subjects, value.subjectId).map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.academicYear} {subject.name}</option>
          ))}
        </Select>
        <span className="text-xs text-txt-3">{subjectLocked ? t("builder.subjectLockedHint") : t("builder.subjectHint")}</span>
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t("builder.openAtLabel")}</span>
          <DateTimeField value={value.openAt} onChange={(openAt) => onChange({ openAt })} />
          <span className="text-xs text-txt-3">{t("builder.openAtHint")}</span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t("builder.closeAtLabel")}</span>
          <DateTimeField value={value.closeAt} onChange={(closeAt) => onChange({ closeAt })} defaultTime="23:59" />
          <span className="text-xs text-txt-3">{t("builder.closeAtHint")}</span>
        </label>
      </div>
    </div>
  );
}
