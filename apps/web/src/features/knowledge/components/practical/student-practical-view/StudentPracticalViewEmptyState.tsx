import { useTranslation } from "react-i18next";
import { EmptyState, FileUpload } from "@tapizlabs/ui";

export function StudentPracticalViewEmptyState() {
  const { t } = useTranslation("knowledge");
  return <EmptyState glyph="materials" icon={<FileUpload size={22} />} message={t("practical.studentEmpty")} />;
}
