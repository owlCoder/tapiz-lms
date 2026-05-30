import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";

interface MaterialFormHeaderProps {
  isEdit: boolean;
}

export function MaterialFormHeader({ isEdit }: MaterialFormHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.15)] bg-[rgba(94,231,255,0.08)]">
        <Icon.Layers size={16} className="text-[var(--color-primary-300)]" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[var(--color-txt-1)]">
          {isEdit ? t("materials.formTitleEdit") : t("materials.formTitleNew")}
        </p>
        <p className="text-[10px] uppercase tracking-wide text-[var(--color-txt-4)]">
          {isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
        </p>
      </div>
    </div>
  );
}

