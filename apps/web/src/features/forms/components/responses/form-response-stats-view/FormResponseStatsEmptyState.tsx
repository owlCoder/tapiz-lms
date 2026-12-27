import { useTranslation } from "react-i18next";
import { BarChart, EmptyState } from "@tapizlabs/ui";

export function FormResponseStatsEmptyState() {
  const { t } = useTranslation("forms");
  return <EmptyState size="compact" surface={false} icon={<BarChart size={20} />} title={t("statsView.noData")} description={t("statsView.empty")} />;
}
