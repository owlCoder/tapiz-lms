import * as Icon from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { SlideElement } from "../../../models";
import type { ElementAlign } from "../../editor/useDeckEditorManager";
import { TapizColorPicker } from "../TapizColorPicker";
import {
  AlignGlyphFor,
  CompactSlider,
  DistributeGlyph,
  MetricInput,
  RibbonGroup,
  ToolButton,
} from "./ToolbarPrimitives";

const ALIGN_ACTIONS: { edge: ElementAlign; labelKey: string }[] = [
  { edge: "left",    labelKey: "toolbar.alignLeft" },
  { edge: "centerX", labelKey: "toolbar.alignCenterX" },
  { edge: "right",   labelKey: "toolbar.alignRight" },
  { edge: "top",     labelKey: "toolbar.alignTop" },
  { edge: "centerY", labelKey: "toolbar.alignCenterY" },
  { edge: "bottom",  labelKey: "toolbar.alignBottom" },
];

interface FormatRibbonProps {
  selected: SlideElement | null;
  canDistribute: boolean;
  onAlignElements: (edge: ElementAlign) => void;
  onDistributeElements: (axis: "horizontal" | "vertical") => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideElement>) => void;
}

export function FormatRibbon({
  selected,
  canDistribute,
  onAlignElements,
  onDistributeElements,
  onUpdateElement,
}: FormatRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      {/* Shadow lives on `ElementBase`, and corner rounding now applies to images as
          well as rectangles, so this group serves both. Ellipses and triangles have no
          meaningful corner radius, so the slider is omitted for them. */}
      {(selected?.type === "shape" || selected?.type === "image") ? (
        <RibbonGroup label={t("toolbar.effectsGroup")}>
          <div className="flex items-center gap-2">
            <ToolButton
              onClick={() => onUpdateElement(selected.id, {
                shadow: selected.shadow ? undefined : {
                  color: "#171321", offsetX: 10, offsetY: 12, blur: 0,
                },
              } as Partial<SlideElement>)}
              title={t("inspector.shadow")}
              active={Boolean(selected.shadow)}
            >
              <Icon.Layers size={15} />
            </ToolButton>
            {selected.type === "image" || selected.shape === "rect" ? (
              <CompactSlider
                min={0}
                max={240}
                value={selected.cornerRadius ?? 0}
                valueLabel={`${Math.round(selected.cornerRadius ?? 0)}px`}
                label={t("inspector.cornerRadius")}
                onChange={(cornerRadius) => onUpdateElement(selected.id, { cornerRadius } as Partial<SlideElement>)}
              />
            ) : null}
          </div>
          {selected.shadow ? (
            <div className="flex items-center gap-2">
              <TapizColorPicker
                value={selected.shadow.color}
                title={t("inspector.shadowColor")}
                onChange={(color) => onUpdateElement(selected.id, {
                  shadow: { ...selected.shadow!, color },
                } as Partial<SlideElement>)}
              />
              <CompactSlider
                min={-40}
                max={40}
                value={selected.shadow.offsetX}
                valueLabel={`${selected.shadow.offsetX}px`}
                label={t("inspector.shadowX")}
                onChange={(offsetX) => onUpdateElement(selected.id, {
                  shadow: { ...selected.shadow!, offsetX },
                } as Partial<SlideElement>)}
              />
              <CompactSlider
                min={-40}
                max={40}
                value={selected.shadow.offsetY}
                valueLabel={`${selected.shadow.offsetY}px`}
                label={t("inspector.shadowY")}
                onChange={(offsetY) => onUpdateElement(selected.id, {
                  shadow: { ...selected.shadow!, offsetY },
                } as Partial<SlideElement>)}
              />
              <CompactSlider
                min={0}
                max={40}
                value={selected.shadow.blur}
                valueLabel={`${selected.shadow.blur}px`}
                label={t("inspector.shadowBlur")}
                onChange={(blur) => onUpdateElement(selected.id, {
                  shadow: { ...selected.shadow!, blur },
                } as Partial<SlideElement>)}
              />
            </div>
          ) : null}
        </RibbonGroup>
      ) : null}

      <RibbonGroup label={t("toolbar.positionGroup")}>
        {selected ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <>
              <MetricInput label="X" value={selected.x} onChange={(x) => onUpdateElement(selected.id, { x })} />
              <MetricInput label="Y" value={selected.y} onChange={(y) => onUpdateElement(selected.id, { y })} />
              <MetricInput label="W" value={selected.w} onChange={(w) => onUpdateElement(selected.id, { w })} />
              <MetricInput label="H" value={selected.h} onChange={(h) => onUpdateElement(selected.id, { h })} />
            </>
          </div>
        ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
      </RibbonGroup>

      {/* Two or more elements align to the selection's bounding box; a lone element aligns to
          the slide. Distribute evens out the gaps and needs at least three. */}
      <RibbonGroup label={t("toolbar.alignGroup")}>
        {selected ? (
          <div className="grid grid-cols-4 gap-x-1">
            {ALIGN_ACTIONS.map(({ edge, labelKey }) => (
              <ToolButton
                key={edge}
                onClick={() => onAlignElements(edge)}
                title={t(labelKey)}
              >
                <AlignGlyphFor edge={edge} />
              </ToolButton>
            ))}
            <ToolButton
              onClick={() => onDistributeElements("horizontal")}
              title={t("toolbar.distributeH")}
              disabled={!canDistribute}
            >
              <DistributeGlyph axis="horizontal" />
            </ToolButton>
            <ToolButton
              onClick={() => onDistributeElements("vertical")}
              title={t("toolbar.distributeV")}
              disabled={!canDistribute}
            >
              <DistributeGlyph axis="vertical" />
            </ToolButton>
          </div>
        ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
      </RibbonGroup>

      <RibbonGroup label={t("toolbar.transformGroup")}>
        {selected ? (
          <>
            <CompactSlider
              min={0}
              max={360}
              value={selected.rotation}
              valueLabel={`${Math.round(selected.rotation)}°`}
              label={t("inspector.rotation")}
              onChange={(rotation) => onUpdateElement(selected.id, { rotation })}
            />
            <CompactSlider
              min={10}
              max={100}
              value={Math.round((selected.opacity ?? 1) * 100)}
              valueLabel={`${Math.round((selected.opacity ?? 1) * 100)}%`}
              label={t("inspector.opacity")}
              onChange={(opacity) => onUpdateElement(selected.id, { opacity: opacity / 100 })}
            />
          </>
        ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
      </RibbonGroup>
    </>
  );
}
