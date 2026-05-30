import { useTranslation } from "react-i18next";
import { EmptyState } from "../../../../../shared/components/shared/EmptyState";

export function StudentPracticalViewEmptyState() {
  const { t } = useTranslation("knowledge");
  return <EmptyState message={t("practical.studentEmpty")} />;
}
