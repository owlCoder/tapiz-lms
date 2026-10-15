import { useTranslation } from "react-i18next";
import { TableEmptyState } from "../../../../../../shared/components/shared/TableEmptyState";

export function QuestionBankEmptyState() {
  const { t } = useTranslation("knowledge");

  return (
    <TableEmptyState size="compact" glyph="knowledge" message={t("banks.empty")} description={t("banks.emptyBody")} />
  );
}
