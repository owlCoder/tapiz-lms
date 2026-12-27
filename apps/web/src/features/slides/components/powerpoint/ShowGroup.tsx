import { useTranslation } from "react-i18next";
import { Play, Presentation, SlidersHorizontal } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";

interface ShowGroupProps {
  paneOpen: boolean;
  onFromStart: () => void;
  onFromCurrent: () => void;
  onTogglePane: () => void;
}

export function ShowGroup({ paneOpen, onFromStart, onFromCurrent, onTogglePane }: ShowGroupProps) {
  const { t } = useTranslation("slides");
  return (
    <>
      <RibbonGroup label={t("ribbon.show")}>
        <RibbonButton icon={<Presentation size={20} />} label={t("ribbon.fromStart")} onClick={onFromStart} />
        <RibbonButton icon={<Play size={20} />} label={t("ribbon.fromCurrent")} onClick={onFromCurrent} />
      </RibbonGroup>
      <RibbonGroup label={t("ribbon.view")}>
        <RibbonButton icon={<SlidersHorizontal size={20} />} label={t("ribbon.formatPane")} active={paneOpen} onClick={onTogglePane} />
      </RibbonGroup>
    </>
  );
}
