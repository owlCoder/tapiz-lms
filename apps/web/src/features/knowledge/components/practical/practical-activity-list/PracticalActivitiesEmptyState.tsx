import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

export function PracticalActivitiesEmptyState() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="py-10 text-center rounded-lg border border-dashed border-border-hi">
      <Icon.FileUpload size={24} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{t("practical.empty")}</p>
    </div>
  );
}

