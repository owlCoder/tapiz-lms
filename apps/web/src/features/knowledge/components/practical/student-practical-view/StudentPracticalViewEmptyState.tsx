import { useTranslation } from "react-i18next";
import { EmptyState, FileUpload } from "@tapizlabs/ui";

export function StudentPracticalViewEmptyState() {
  const { t } = useTranslation("knowledge");
  return <EmptyState icon={<FileUpload size={22} />} title={t("practical.studentEmpty")} description={t("practical.studentEmptyHint")} />;
}
