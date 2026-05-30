import { useTranslation } from "react-i18next";
import { Check } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { adminInputClass as inputClass } from "../../../components/adminFormStyles";
import { TranslationFields } from "../TranslationFields";
import type { IncidentTitleEditorProps } from "./types";

export function IncidentTitleEditor({
  title,
  originalTitle,
  translations,
  savingTitle,
  savingTranslations,
  onTitleChange,
  onTranslationsChange,
  onSaveTitle,
  onSaveTranslations,
}: IncidentTitleEditorProps) {
  const { t } = useTranslation("admin");

  return (
    <div>
      <div className="font-mono text-[9px] tracking-widest uppercase mb-1 text-txt-4">
        {t("status.titleField")}
      </div>
      <div className="flex gap-2 mb-2">
        <input className={`${inputClass} flex-1`} value={title} onChange={(e) => onTitleChange(e.target.value)} />
        <Button
          variant="primary"
          size="xs"
          icon={<Check size={12} />}
          onClick={onSaveTitle}
          loading={savingTitle}
          disabled={!title.trim() || title.trim() === originalTitle}
        >
          {t("status.save")}
        </Button>
      </div>
      <div className="font-mono text-[9px] tracking-widest uppercase mb-1 text-txt-4">
        {t("status.titleTranslations")}
      </div>
      <TranslationFields original={title || originalTitle} value={translations} onChange={onTranslationsChange} />
      <div className="flex justify-end mt-2">
        <Button
          variant="primary"
          size="xs"
          icon={<Check size={12} />}
          onClick={onSaveTranslations}
          loading={savingTranslations}
        >
          {t("status.saveTitleTranslations")}
        </Button>
      </div>
    </div>
  );
}
