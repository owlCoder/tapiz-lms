import { useTranslation } from "react-i18next";
import { CopyPlus, Plus, Trash } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { RibbonStack } from "../../../../shared/components/ui/ribbon/RibbonStack";

interface SlidesGroupProps {
  canDelete: boolean;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function SlidesGroup({ canDelete, onAdd, onDuplicate, onDelete }: SlidesGroupProps) {
  const { t } = useTranslation("slides");
  return (
    <RibbonGroup label={t("ribbon.slides")}>
      <RibbonButton icon={<Plus size={20} />} label={t("sorter.add")} onClick={onAdd} />
      <RibbonStack>
        <RibbonButton size="small" icon={<CopyPlus size={15} />} label={t("ribbon.duplicate")} onClick={onDuplicate} />
        <RibbonButton size="small" icon={<Trash size={15} />} label={t("ribbon.delete")} disabled={!canDelete} onClick={onDelete} />
      </RibbonStack>
    </RibbonGroup>
  );
}
