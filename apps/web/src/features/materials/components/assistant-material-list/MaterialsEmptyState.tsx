import { useTranslation } from "react-i18next";
import { EmptyState, Layers, Surface } from "@tapizlabs/ui";

export function MaterialsEmptyState() {
  const { t } = useTranslation("subjects");

  return (
    <Surface padding="none" className="overflow-hidden">
      <EmptyState glyph="materials" icon={<Layers size={22} />} title={t("materials.emptyTitle")} description={t("materials.emptyBody")} size="large" surface={false} />
    </Surface>
  );
}
