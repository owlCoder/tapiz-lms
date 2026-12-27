import { useTranslation } from "react-i18next";
import { EmptyState, Layers } from "@tapizlabs/ui";

export function StudentMaterialsEmptyState() {
  const { t } = useTranslation("subjects");
  return <EmptyState icon={<Layers size={22} />} title={t("materials.studentEmpty")} description={t("materials.studentEmptyHint")} />;
}
