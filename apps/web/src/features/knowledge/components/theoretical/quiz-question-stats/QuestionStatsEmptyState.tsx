import { useTranslation } from "react-i18next";
import { EmptyState } from "@tapiz/ui";
import { BarChart } from "@tapiz/ui";

export function QuestionStatsEmptyState() {
  const { t } = useTranslation("knowledge");

  return <EmptyState icon={<BarChart size={22} />} message={t("quiz.qstats.empty")} />;
}


