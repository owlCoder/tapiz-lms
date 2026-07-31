import { useTranslation } from "react-i18next";
import { TableEmptyState } from "../../../../../shared/components/shared/TableEmptyState";

export function PracticalActivitiesEmptyState() {
  const { t } = useTranslation("knowledge");

  return (
    <TableEmptyState size="compact" message={t("practical.empty")} />
  );
}

