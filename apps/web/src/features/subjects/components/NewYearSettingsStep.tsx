import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@stative/sdk/subjects";
import { Select } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import { TemplateAssistantChecklist } from "./TemplateAssistantChecklist";
import { TemplateCopyOptions } from "./TemplateCopyOptions";

interface NewYearSettingsStepProps {
  source: Subject;
  academicYear: string;
  years: string[];
  onYear: (academicYear: string) => void;
  options: Required<SubjectTemplateCopyOptions>;
  onOption: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
  preview: SubjectTemplatePreview | null;
  previewLoading: boolean;
  previewFailed: boolean;
  onRetryPreview: () => void;
  assistantIds: Set<number>;
  onToggleAssistant: (assistantId: number) => void;
}

/** Which year is made, and what of the subject's content goes into it. */
export function NewYearSettingsStep({ source, academicYear, years, onYear, options, onOption, preview, previewLoading, previewFailed, onRetryPreview, assistantIds, onToggleAssistant }: NewYearSettingsStepProps) {
  const { t } = useNamespace("subjects");

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-(--tapiz-bg-surface-muted) px-4 py-3">
        <p className="text-sm font-semibold text-txt-1">{source.name}</p>
        <p className="text-xs text-txt-2">{[source.code, source.smer].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 text-xs text-txt-3">{t("newYear.basicsHint")}</p>
      </div>
      <div>
        <label className="label" htmlFor="new-academic-year">{t("form.academicYearLabel")}</label>
        <Select id="new-academic-year" className="input-field w-full" value={academicYear} onChange={(event) => onYear(event.target.value)}>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </Select>
      </div>
      <TemplateCopyOptions
        options={options}
        preview={preview}
        loading={previewLoading}
        failed={previewFailed}
        onRetry={onRetryPreview}
        onChange={onOption}
        hint={t("newYear.copyHint")}
      />
      <TemplateAssistantChecklist templateSubjectId={source.id} selectedAssistantIds={assistantIds} onToggle={onToggleAssistant} />
    </div>
  );
}
