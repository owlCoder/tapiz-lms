import { useTranslation } from "react-i18next";
import { Layers, Surface } from "@tapizlabs/ui";

interface MaterialsHeaderProps {
  total: number;
}

export function MaterialsHeader({ total }: MaterialsHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <Surface padding="md" className="relative overflow-hidden">
      <p className="relative flex items-center gap-2 text-sm text-txt-3">
        <Layers size={15} className="text-primary-300" />
        {t("materials.item_other", { count: total })}
      </p>
    </Surface>
  );
}
