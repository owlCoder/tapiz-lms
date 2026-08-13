import { useTranslation } from "react-i18next";
import { EmptyState } from "@tapizlabs/ui";
import { BarChart } from "@tapizlabs/ui";

export function QuestionStatsEmptyState() {
  const { t } = useTranslation("knowledge");

  return <EmptyState glyph="knowledge" icon={<BarChart size={22} />} message={t("quiz.qstats.empty")} />;
}

