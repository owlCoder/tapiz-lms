import { useTranslation } from "react-i18next";
import { EmptyState, Layers } from "@tapizlabs/ui";

export function StudentMaterialsEmptyState() {
  const { t } = useTranslation("subjects");
  return <EmptyState glyph="materials" icon={<Layers size={22} />} message={t("materials.studentEmpty")} />;
}
