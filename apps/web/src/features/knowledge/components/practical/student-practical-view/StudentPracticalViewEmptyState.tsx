import { useTranslation } from "react-i18next";
import { EmptyState } from "@tapiz/ui";

export function StudentPracticalViewEmptyState() {
  const { t } = useTranslation("knowledge");
  return <EmptyState message={t("practical.studentEmpty")} />;
}

