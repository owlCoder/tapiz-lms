import { useTranslation } from "react-i18next";
import { ChevronsDown, ChevronsUp, Copy, Trash } from "@tapizlabs/ui";
import type { SlideElement } from "../../models";
import type { ElementAlign } from "../editor/useDeckEditorManager";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import { AlignGlyphFor, CompactSlider, DistributeGlyph, MetricInput } from "../toolbar/slide-toolbar/ToolbarPrimitives";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";

const EDGES: { edge: ElementAlign; labelKey: string }[] = [
  { edge: "left", labelKey: "toolbar.alignLeft" },
  { edge: "centerX", labelKey: "toolbar.alignCenterX" },
  { edge: "right", labelKey: "toolbar.alignRight" },
  { edge: "top", labelKey: "toolbar.alignTop" },
  { edge: "centerY", labelKey: "toolbar.alignCenterY" },
  { edge: "bottom", labelKey: "toolbar.alignBottom" },
];

interface ArrangeSectionProps {
  element: SlideElement;
  /** Distributing needs three elements; two leave a single, already even gap. */
  canDistribute: boolean;
  onDuplicate: () => void;
  onReorder: (direction: "front" | "back") => void;
  onDelete: () => void;
  onAlign: (edge: ElementAlign) => void;
  onDistribute: (axis: "horizontal" | "vertical") => void;
  onUpdate: (patch: Partial<SlideElement>) => void;
}

export function ArrangeSection({ element, canDistribute, onDuplicate, onReorder, onDelete, onAlign, onDistribute, onUpdate }: ArrangeSectionProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      <InspectorSection title={t("toolbar.arrangeGroup")}>
        <div className="flex items-center gap-1">
          <ToolButton onClick={onDuplicate} title={t("toolbar.duplicate")}><Copy size={15} /></ToolButton>
          <ToolButton onClick={() => onReorder("front")} title={t("toolbar.bringFront")}><ChevronsUp size={15} /></ToolButton>
          <ToolButton onClick={() => onReorder("back")} title={t("toolbar.sendBack")}><ChevronsDown size={15} /></ToolButton>
          <span className="grow" />
          <ToolButton onClick={onDelete} title={t("toolbar.deleteElement")}><Trash size={15} className="text-warn" /></ToolButton>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {EDGES.map(({ edge, labelKey }) => (
            <ToolButton key={edge} onClick={() => onAlign(edge)} title={t(labelKey)}><AlignGlyphFor edge={edge} /></ToolButton>
          ))}
          <ToolButton onClick={() => onDistribute("horizontal")} title={t("toolbar.distributeH")} disabled={!canDistribute}><DistributeGlyph axis="horizontal" /></ToolButton>
          <ToolButton onClick={() => onDistribute("vertical")} title={t("toolbar.distributeV")} disabled={!canDistribute}><DistributeGlyph axis="vertical" /></ToolButton>
        </div>
      </InspectorSection>
      <InspectorSection title={t("toolbar.positionGroup")}>
        <div className="grid grid-cols-2 gap-2">
          <MetricInput label="X" value={element.x} onChange={(x) => onUpdate({ x })} />
          <MetricInput label="Y" value={element.y} onChange={(y) => onUpdate({ y })} />
          <MetricInput label="W" value={element.w} onChange={(w) => onUpdate({ w })} />
          <MetricInput label="H" value={element.h} onChange={(h) => onUpdate({ h })} />
        </div>
        <CompactSlider min={0} max={360} value={element.rotation} valueLabel={`${Math.round(element.rotation)}°`} label={t("inspector.rotation")} onChange={(rotation) => onUpdate({ rotation })} />
        <CompactSlider
          min={10}
          max={100}
          value={Math.round((element.opacity ?? 1) * 100)}
          valueLabel={`${Math.round((element.opacity ?? 1) * 100)}%`}
          label={t("inspector.opacity")}
          onChange={(opacity) => onUpdate({ opacity: opacity / 100 })}
        />
      </InspectorSection>
    </>
  );
}
