import { useTranslation } from "react-i18next";
import { EmptyState } from "../../../../shared/components/shared/EmptyState";

export function StudentMaterialsEmptyState() {
  const { t } = useTranslation("subjects");
  return <EmptyState message={t("materials.studentEmpty")} />;
}
