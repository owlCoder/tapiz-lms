import { useTranslation } from "react-i18next";
import * as Icon from "../../../../../shared/components/icons";

export function PracticalActivitiesEmptyState() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="py-10 text-center border border-dashed border-[var(--color-border-hi)]">
      <Icon.FileUpload size={24} className="mx-auto mb-2 text-[var(--color-txt-4)]" />
      <p className="text-sm text-[var(--color-txt-3)]">{t("practical.empty")}</p>
    </div>
  );
}
