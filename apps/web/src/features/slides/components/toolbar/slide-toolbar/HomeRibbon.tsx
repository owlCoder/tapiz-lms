import { Input, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { LineElement, ShapeElement, SlideElement, TextElement } from "../../../models";
import type { TextFormatting } from "../../editor/textElementFormat";
import { TapizColorPicker } from "../TapizColorPicker";
import { SpacingMenu, type SpacingPreset } from "../SpacingMenu";
import {
  AlignGlyph,
  RibbonAction,
  RibbonGroup,
  ToolButton,
} from "./ToolbarPrimitives";
import {
  DECK_FONT_CATEGORY_ORDER,
  deckFontsByCategory,
  isDeckFontId,
} from "../../../templates/deckFonts";

/** PowerPoint's line-spacing presets, as multipliers of the font size. */
const LINE_HEIGHT_PRESETS: SpacingPreset[] = [1, 1.15, 1.5, 2, 2.5, 3]
  .map((value) => ({ value, label: value.toFixed(value === 1.15 ? 2 : 1) }));

/** Named letter-spacing steps, mirroring Word's Very Tight ... Very Loose scale. */
const LETTER_SPACING_PRESETS: { value: number; labelKey: string }[] = [
  { value: -1.5, labelKey: "inspector.tracking.veryTight" },
  { value: -0.75, labelKey: "inspector.tracking.tight" },
  { value: 0, labelKey: "inspector.tracking.normal" },
  { value: 1.5, labelKey: "inspector.tracking.loose" },
  { value: 3, labelKey: "inspector.tracking.veryLoose" },
];

/** Applied when an element has no explicit `lineHeight`; matches `.slides-text-content`. */
export const DEFAULT_LINE_HEIGHT = 1.16;

type TextSpacingPatch = Pick<Partial<TextElement>, "lineHeight" | "letterSpacing">;

interface HomeRibbonProps {
  selected: SlideElement | null;
  textFormatting: TextFormatting | null;
  slideBackground: string;
  colourTargets: SlideElement[];
  updateTextFormatting: (patch: Partial<TextFormatting>) => void;
  updateTextSpacing: (patch: TextSpacingPatch) => void;
  setSpacingDialogOpen: (open: boolean) => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideElement>) => void;
  onSlideBackground: (color: string) => void;
  onDuplicateElement: () => void;
  onReorder: (direction: "front" | "back") => void;
  onDeleteElement: () => void;
}

export function HomeRibbon({
  selected,
  textFormatting,
  slideBackground,
  colourTargets,
  updateTextFormatting,
  updateTextSpacing,
  setSpacingDialogOpen,
  onUpdateElement,
  onSlideBackground,
  onDuplicateElement,
  onReorder,
  onDeleteElement,
}: HomeRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      <RibbonGroup label={t("toolbar.styleGroup")} className="slides-ribbon-style-group">
        <div className="flex items-center gap-1.5">
          <TapizColorPicker
            value={selected?.type === "text"
              ? textFormatting?.color ?? "#171321"
              : selected?.type === "shape"
                ? (selected as ShapeElement).fill ?? "#3b7fd4"
                : selected?.type === "line"
                  ? (selected as LineElement).stroke ?? "#171321"
                  : slideBackground}
            title={selected ? t(`inspector.type.${selected.type}`) : t("inspector.background")}
            onChange={(color) => {
              if (!selected) {
                onSlideBackground(color);
                return;
              }
              // Text recolours through the formatting path; shapes and lines
              // take the colour on the property their own type uses, so a
              // mixed selection restyles every member appropriately.
              updateTextFormatting({ color });
              for (const element of colourTargets) {
                if (element.type === "shape") {
                  onUpdateElement(element.id, { fill: color } as Partial<SlideElement>);
                } else if (element.type === "line") {
                  onUpdateElement(element.id, { stroke: color } as Partial<SlideElement>);
                }
              }
            }}
          />
          {selected?.type === "text" && textFormatting ? (
            <>
              <Select
                value={textFormatting.fontFamily}
                onChange={(event) => updateTextFormatting({ fontFamily: event.target.value })}
                className="h-8 w-36 shrink-0 py-0 text-xs"
                aria-label={t("inspector.font")}
              >
                {DECK_FONT_CATEGORY_ORDER.map((category) => (
                  <optgroup key={category} label={t(`inspector.fontCategory.${category}`)}>
                    {deckFontsByCategory(category).map((font) => (
                      // Rendering each name in its own face makes the choice
                      // visible before it is applied.
                      <option key={font.id} value={font.id} style={{ fontFamily: font.stack }}>
                        {font.id}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {!isDeckFontId(textFormatting.fontFamily) ? (
                  // A deck authored with a family no longer offered keeps its
                  // value selectable, so opening the picker cannot silently
                  // rewrite existing formatting.
                  <option value={textFormatting.fontFamily}>{textFormatting.fontFamily}</option>
                ) : null}
              </Select>
              <Input
                type="number"
                min={8}
                max={320}
                value={textFormatting.fontSize}
                onChange={(event) => updateTextFormatting({
                  fontSize: Math.max(8, Math.min(320, Number(event.target.value))),
                })}
                className="h-8 w-16 shrink-0 px-2 text-xs tabular-nums"
                aria-label={t("inspector.fontSize")}
              />
              <SpacingMenu
                icon={<Icon.AlignJustify size={15} />}
                title={t("inspector.lineHeight")}
                presets={LINE_HEIGHT_PRESETS}
                value={selected.lineHeight ?? DEFAULT_LINE_HEIGHT}
                onChange={(lineHeight) => updateTextSpacing({ lineHeight })}
                onOpenCustom={() => setSpacingDialogOpen(true)}
              />
            </>
          ) : (
            <span className="px-1 text-xs text-txt-3">{t("toolbar.slideBackground")}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {selected?.type === "text" && textFormatting ? (
            <>
              <ToolButton
                onClick={() => updateTextFormatting({ bold: !textFormatting.bold })}
                title={t("inspector.bold")}
                active={textFormatting.bold}
              >
                <span className="text-sm font-bold">B</span>
              </ToolButton>
              {(["left", "center", "right"] as const).map((align) => (
                <ToolButton
                  key={align}
                  onClick={() => updateTextFormatting({ align })}
                  title={t(`inspector.align.${align}`)}
                  active={textFormatting.align === align}
                >
                  <AlignGlyph align={align} />
                </ToolButton>
              ))}
              <SpacingMenu
                icon={<Icon.ChevronsLeftRight size={15} />}
                title={t("inspector.letterSpacing")}
                presets={LETTER_SPACING_PRESETS.map(({ value, labelKey }) => ({
                  value,
                  label: t(labelKey),
                }))}
                value={selected.letterSpacing ?? 0}
                onChange={(letterSpacing) => updateTextSpacing({ letterSpacing })}
                onOpenCustom={() => setSpacingDialogOpen(true)}
              />
            </>
          ) : (
            <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectTextHint")}</span>
          )}
        </div>
      </RibbonGroup>

      <RibbonGroup label={t("toolbar.arrangeGroup")}>
        <div className="grid grid-cols-2 gap-x-1">
          <RibbonAction
            icon={<Icon.Copy size={15} />}
            label={t("toolbar.duplicate")}
            onClick={onDuplicateElement}
            disabled={!selected}
          />
          <RibbonAction
            icon={<Icon.ChevronsUp size={15} />}
            label={t("toolbar.bringFront")}
            onClick={() => onReorder("front")}
            disabled={!selected}
          />
          <RibbonAction
            icon={<Icon.ChevronsDown size={15} />}
            label={t("toolbar.sendBack")}
            onClick={() => onReorder("back")}
            disabled={!selected}
          />
          <RibbonAction
            icon={<Icon.Trash size={15} />}
            label={t("toolbar.deleteElement")}
            onClick={onDeleteElement}
            disabled={!selected}
            danger
          />
        </div>
      </RibbonGroup>
    </>
  );
}
