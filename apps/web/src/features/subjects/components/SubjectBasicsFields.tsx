import { Select, Switch } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../../utils/academicYear";
import type { SubjectFormProps } from "./SubjectForm.types";
import { TemplateSubjectPicker } from "./TemplateSubjectPicker";

const YEAR_OPTIONS = getAcademicYearOptions(2, 2);
// Study program codes; subjects store the code itself.
const MAJORS = ["PR", "RN", "SI", "IT", "AR", "MR"];

/** What the subject is called and where it belongs. */
export function SubjectBasicsFields(props: SubjectFormProps) {
  const { t } = useNamespace("subjects");
  const { mode, name, code, academicYear, smer = "PR", studyProgramId, studyPrograms = [] } = props;
  const currentYear = getCurrentAcademicYear();
  // An older subject may carry a year outside the usual range; it must stay selectable.
  const years = academicYear && !YEAR_OPTIONS.includes(academicYear) ? [academicYear, ...YEAR_OPTIONS] : YEAR_OPTIONS;

  return (
    <div className="space-y-4">
      {mode === "create" && props.onApplyTemplate && (
        <TemplateSubjectPicker subjects={props.templateSubjects ?? []} templateSubjectId={props.templateSubjectId ?? null} onPick={props.onApplyTemplate} />
      )}
      <label className="block">
        <span className="label">{t("form.nameLabel")}</span>
        <input className="input-field w-full" placeholder={t("form.namePlaceholder")} value={name} onChange={(e) => props.onNameChange(e.target.value)} />
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[6.5rem_minmax(0,1fr)_5rem]">
        <label className="block">
          <span className="label">{t("form.codeLabel")}</span>
          <input className="input-field w-full font-mono" placeholder={t("form.codePlaceholder")} value={code} onChange={(e) => props.onCodeChange(e.target.value.toUpperCase())} />
        </label>
        <div>
          <label className="label">{t("form.academicYearLabel")}</label>
          <Select className="input-field w-full" value={academicYear || currentYear} onChange={(e) => props.onAcademicYearChange(e.target.value)}>
            {years.map((year) => (
              <option key={year} value={year}>{year}{year === currentYear ? ` ${t("form.currentYear")}` : ""}</option>
            ))}
          </Select>
        </div>
        <div>
          <label className="label">{t("form.majorLabel")}</label>
          {mode === "create" ? (
            <Select className="input-field w-full" value={smer} onChange={(e) => props.onSmerChange?.(e.target.value)}>
              {MAJORS.map((major) => <option key={major} value={major}>{major}</option>)}
            </Select>
          ) : (
            // The major is part of the subject's identity and stays as it was set.
            <input className="input-field w-full" value={smer} disabled title={t("form.majorReadonly")} />
          )}
        </div>
      </div>
      {mode === "edit" && (props.yearCount ?? 1) > 1 && code !== props.originalCode && (
        <Switch
          checked={props.codeForAllYears ?? true}
          onChange={(checked) => props.onCodeForAllYears?.(checked)}
          label={t("form.codeForAllYears", { count: props.yearCount })}
          description={t("form.codeForAllYearsHint")}
        />
      )}
      {studyPrograms.length > 0 && (
        <div>
          <label className="label">{t("form.studyProgramLabel")}</label>
          <Select className="input-field w-full" value={studyProgramId ?? ""} onChange={(e) => props.onStudyProgramIdChange(e.target.value ? Number(e.target.value) : null)}>
            <option value="">{t("form.studyProgramNone")}</option>
            {studyPrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
          </Select>
          <p className="mt-1 text-xs text-txt-3">{t("form.studyProgramHint")}</p>
        </div>
      )}
    </div>
  );
}
