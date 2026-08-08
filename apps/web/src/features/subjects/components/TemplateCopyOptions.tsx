import { Button, RefreshCw, Switch } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@tapizlabs/sdk/subjects";

interface TemplateCopyOptionsProps {
  options: Required<SubjectTemplateCopyOptions>;
  preview: SubjectTemplatePreview | null;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onChange: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
}

const optionKeys: Array<keyof SubjectTemplateCopyOptions> = [
  "copySyllabus", "copyScoreSheet", "copyQuizzes", "copyForms", "copyMaterials", "copyPostTemplates",
];

export function TemplateCopyOptions({ options, preview, loading, failed, onRetry, onChange }: TemplateCopyOptionsProps) {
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

  return (
    <div className="space-y-2 rounded-xl border border-border/60 bg-ink-200 p-3">
      <div>
        <p className="text-sm font-semibold text-txt-1">{t("form.templateCopyTitle")}</p>
        <p className="mt-0.5 text-xs text-txt-3">{t("form.templateCopyHint")}</p>
      </div>
      {loading ? <p className="text-xs text-txt-3">{t("form.templatePreviewLoading")}</p> : null}
      {failed ? <div className="flex items-center justify-between gap-2 text-xs text-warn"><span>{t("form.templatePreviewError")}</span><Button size="xs" variant="secondary" icon={<RefreshCw size={13} />} onClick={onRetry}>{t("form.templatePreviewRetry")}</Button></div> : null}
      <div className="divide-y divide-border/50 border-y border-border/50">
        {optionKeys.filter((key) => key !== "copyPostTemplates" || (preview?.postTemplates ?? 0) > 0).map((key) => (
          <div key={key} className="flex min-h-11 items-center gap-2 py-1 text-xs text-txt-2">
            <Switch
              checked={options[key]}
              onChange={(checked) => onChange(key, checked)}
              label={t(`form.templateOptions.${key}`)}
              className="min-h-11 flex-1 !justify-start gap-2 [&>button]:order-first"
            />
            <span className="ml-auto text-2xs text-txt-4">{t("form.templateCopyCount", { count: countFor(key) })}</span>
          </div>
        ))}
        <div className="flex min-h-11 items-center py-1 text-xs text-txt-2">
          <Switch
            checked={options.shiftDeadlines}
            onChange={(checked) => onChange("shiftDeadlines", checked)}
            label={t("form.templateOptions.shiftDeadlines")}
            className="min-h-11 flex-1 !justify-start gap-2 [&>button]:order-first"
          />
        </div>
      </div>
      {preview && preview.deadlineShiftDays !== 0 ? (
        <p className="text-2xs text-txt-3">{t("form.templateDeadlineShift", { count: preview.deadlineShiftDays })}</p>
      ) : null}
      {(preview?.postTemplates ?? 0) === 0 ? <p className="text-2xs text-txt-4">{t("form.templatePrivateTemplateHint")}</p> : null}
    </div>
  );
}
