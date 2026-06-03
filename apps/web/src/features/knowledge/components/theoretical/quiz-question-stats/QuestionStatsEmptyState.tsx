import { useTranslation } from "react-i18next";
import { EmptyState } from "../../../../../shared/components/shared/EmptyState";
import { BarChart } from "../../../../../shared/components/icons";

export function QuestionStatsEmptyState() {
  const { t } = useTranslation("knowledge");

  return <EmptyState icon={<BarChart size={22} />} message={t("quiz.qstats.empty")} />;
}
