import { Button, RefreshCw, Switch } from "@stative/ui";
import { useTranslation } from "react-i18next";
import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@stative/sdk/subjects";

interface TemplateCopyOptionsProps {
  options: Required<SubjectTemplateCopyOptions>;
  preview: SubjectTemplatePreview | null;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onChange: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
  /** Replaces the line under the title where students and points are carried over separately. */
  hint?: string;
}

const optionKeys: Array<keyof SubjectTemplateCopyOptions> = [
  "copySyllabus", "copyScoreSheet", "copyQuizzes", "copyForms", "copyMaterials", "copyPostTemplates",
];

export function TemplateCopyOptions({ options, preview, loading, failed, onRetry, onChange, hint }: TemplateCopyOptionsProps) {
  const { t } = useTranslation("subjects");
  const countFor = (key: keyof SubjectTemplateCopyOptions): number => {
    if (!preview) return 0;
    const counts: Record<keyof SubjectTemplateCopyOptions, number> = {
      copySyllabus: preview.syllabusWeeks,
      copyScoreSheet: preview.scoreColumns,
      copyQuizzes: preview.quizzes,
      copyForms: preview.forms,
      copyMaterials: preview.materials,
      copyPostTemplates: preview.postTemplates,
      shiftDeadlines: 0,
    };
    return counts[key];
  };

  const keys = optionKeys.filter((key) => key !== "copyPostTemplates" || (preview?.postTemplates ?? 0) > 0);

  return (
    <div>
      <h4 className="text-sm font-semibold text-txt-1">{t("form.templateCopyTitle")}</h4>
      <p className="text-xs text-txt-3">{hint ?? t("form.templateCopyHint")}</p>
      {loading ? <p className="mt-2 text-xs text-txt-3">{t("form.templatePreviewLoading")}</p> : null}
      {failed ? <div className="mt-2 flex items-center justify-between gap-2 text-xs text-warn"><span>{t("form.templatePreviewError")}</span><Button size="sm" variant="secondary" icon={<RefreshCw size={15} />} onClick={onRetry}>{t("form.templatePreviewRetry")}</Button></div> : null}
      <ul className="mt-2 rounded-xl border border-border">
        {keys.map((key) => (
          <li key={key} className="border-t border-border px-3 py-2 first:border-t-0">
            <Switch checked={options[key]} onChange={(checked) => onChange(key, checked)} label={t(`form.templateOptions.${key}`)} description={t("form.templateCopyCount", { count: countFor(key) })} />
          </li>
        ))}
        <li className="border-t border-border px-3 py-2">
          <Switch checked={options.shiftDeadlines} onChange={(checked) => onChange("shiftDeadlines", checked)} label={t("form.templateOptions.shiftDeadlines")} />
        </li>
      </ul>
      {preview && preview.deadlineShiftDays !== 0 ? (
        <p className="mt-2 text-xs text-txt-3">{t("form.templateDeadlineShift", { count: preview.deadlineShiftDays })}</p>
      ) : null}
      {(preview?.postTemplates ?? 0) === 0 ? <p className="mt-2 text-xs text-txt-3">{t("form.templatePrivateTemplateHint")}</p> : null}
    </div>
  );
}
