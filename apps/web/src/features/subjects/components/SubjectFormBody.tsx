import { Book, CheckSquare, Clock, Copy } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SubjectAttendanceFields } from "./SubjectAttendanceFields";
import { SubjectBasicsFields } from "./SubjectBasicsFields";
import type { SubjectFormProps } from "./SubjectForm.types";
import { SubjectFormSection } from "./SubjectFormSection";
import { SubjectHoursFields } from "./SubjectHoursFields";
import { TemplateAssistantChecklist } from "./TemplateAssistantChecklist";
import { TemplateCopyOptions } from "./TemplateCopyOptions";

/** The fields of a subject on one sheet: what it is on the left, how attendance counts on the right. */
export function SubjectFormBody(props: SubjectFormProps) {
  const { t } = useNamespace("subjects");
  const { templateSubjectId = null, templateCopyOptions, onTemplateCopyOptionChange, onToggleTemplateAssistant } = props;
  const copying = props.mode === "create" && templateSubjectId !== null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-6 md:grid-cols-2">
        <div className="space-y-6">
          <SubjectFormSection icon={<Book size={15} />} title={t("form.tabBasics")}>
            <SubjectBasicsFields {...props} />
          </SubjectFormSection>
          <SubjectFormSection icon={<Clock size={15} />} title={t("form.tabHours")}>
            <SubjectHoursFields {...props} />
          </SubjectFormSection>
        </div>
        <SubjectFormSection icon={<CheckSquare size={15} />} title={t("form.tabAttendance")}>
          <SubjectAttendanceFields {...props} />
        </SubjectFormSection>
      </div>
      {copying && (
        <SubjectFormSection icon={<Copy size={15} />} title={t("form.tabCopy")}>
          <div className="space-y-4">
            {onToggleTemplateAssistant && (
              <TemplateAssistantChecklist templateSubjectId={templateSubjectId} selectedAssistantIds={props.selectedTemplateAssistantIds ?? new Set()} onToggle={onToggleTemplateAssistant} />
            )}
            {templateCopyOptions && onTemplateCopyOptionChange && (
              <TemplateCopyOptions options={templateCopyOptions} preview={props.templatePreview ?? null} loading={props.templatePreviewLoading ?? false} failed={props.templatePreviewError ?? false} onRetry={props.onRetryTemplatePreview ?? (() => undefined)} onChange={onTemplateCopyOptionChange} />
            )}
          </div>
        </SubjectFormSection>
      )}
    </div>
  );
}
