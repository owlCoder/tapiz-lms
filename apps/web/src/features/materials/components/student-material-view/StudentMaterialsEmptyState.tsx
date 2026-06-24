import { useTranslation } from "react-i18next";
import { EmptyState } from "@tapizlabs/ui";

export function StudentMaterialsEmptyState() {
  const { t } = useTranslation("subjects");
  return <EmptyState message={t("materials.studentEmpty")} />;
}

