import { useTranslation } from "react-i18next";
import { EmptyState, Layers, Surface } from "@tapizlabs/ui";

export function MaterialsEmptyState() {
  const { t } = useTranslation("subjects");

  return (
    <Surface padding="none" className="overflow-hidden">
      <EmptyState icon={<Layers size={22} />} message={t("materials.emptyState")} />
    </Surface>
  );
}
