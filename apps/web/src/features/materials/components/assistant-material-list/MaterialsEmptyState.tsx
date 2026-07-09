import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

export function MaterialsEmptyState() {
  const { t } = useTranslation("subjects");

  return (
    <div className="rounded-lg border border-dashed border-border-hi py-8 text-center">
      <Icon.Layers size={26} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{t("materials.emptyState")}</p>
    </div>
  );
}

