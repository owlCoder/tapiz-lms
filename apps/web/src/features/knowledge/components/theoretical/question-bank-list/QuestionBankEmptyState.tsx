import { useTranslation } from "react-i18next";
import * as Icon from "../../../../../shared/components/icons";

export function QuestionBankEmptyState() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="py-10 text-center border border-dashed border-border-hi">
      <Icon.Book size={24} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{t("banks.empty")}</p>
    </div>
  );
}
