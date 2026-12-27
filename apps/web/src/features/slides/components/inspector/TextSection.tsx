import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlignJustify, ChevronsLeftRight, Input, Select } from "@tapizlabs/ui";
import type { TextElement } from "../../models";
import { DECK_FONT_CATEGORY_ORDER, deckFontsByCategory, isDeckFontId } from "../../templates/deckFonts";
import { SpacingDialog } from "../dialogs/SpacingDialog";
import type { TextFormatting } from "../editor/textElementFormat";
import { SpacingMenu, type SpacingPreset } from "../toolbar/SpacingMenu";
import { TapizColorPicker } from "../toolbar/TapizColorPicker";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import { AlignGlyph } from "../toolbar/slide-toolbar/ToolbarPrimitives";
import { InspectorSection } from "../../../../shared/components/ui/InspectorSection";

/** Multipliers of the font size. */
const LINE_HEIGHTS: SpacingPreset[] = [1, 1.15, 1.5, 2, 2.5, 3].map((value) => ({ value, label: value.toFixed(value === 1.15 ? 2 : 1) }));

const TRACKING = [
  { value: -1.5, labelKey: "inspector.tracking.veryTight" },
  { value: -0.75, labelKey: "inspector.tracking.tight" },
  { value: 0, labelKey: "inspector.tracking.normal" },
  { value: 1.5, labelKey: "inspector.tracking.loose" },
  { value: 3, labelKey: "inspector.tracking.veryLoose" },
];

/** Applied when an element has no explicit `lineHeight`; matches `.slides-text-content`. */
const DEFAULT_LINE_HEIGHT = 1.16;

interface TextSectionProps {
  element: TextElement;
  formatting: TextFormatting;
  onColor: (color: string) => void;
  onFormat: (patch: Partial<TextFormatting>) => void;
  onSpacing: (patch: Pick<Partial<TextElement>, "lineHeight" | "letterSpacing">) => void;
}

export function TextSection({ element, formatting, onColor, onFormat, onSpacing }: TextSectionProps) {
  const { t } = useTranslation("slides");
  const [spacingOpen, setSpacingOpen] = useState(false);

  return (
    <InspectorSection title={t("inspector.type.text")}>
      <Select value={formatting.fontFamily} onChange={(event) => onFormat({ fontFamily: event.target.value })} aria-label={t("inspector.font")}>
        {DECK_FONT_CATEGORY_ORDER.map((category) => (
          <optgroup key={category} label={t(`inspector.fontCategory.${category}`)}>
            {deckFontsByCategory(category).map((font) => (
              <option key={font.id} value={font.id} style={{ fontFamily: font.stack }}>{font.id}</option>
            ))}
          </optgroup>
        ))}
        {/* A family no longer offered stays selectable, so opening the list cannot rewrite it. */}
        {!isDeckFontId(formatting.fontFamily) ? <option value={formatting.fontFamily}>{formatting.fontFamily}</option> : null}
      </Select>
      <div className="flex items-center gap-2">
        <TapizColorPicker value={formatting.color ?? "#171321"} title={t("inspector.textColor")} onChange={onColor} />
        <Input
          type="number"
          min={8}
          max={320}
          value={formatting.fontSize}
          onChange={(event) => onFormat({ fontSize: Math.max(8, Math.min(320, Number(event.target.value))) })}
          className="w-20 tabular-nums"
          aria-label={t("inspector.fontSize")}
        />
        <ToolButton onClick={() => onFormat({ bold: !formatting.bold })} title={t("inspector.bold")} active={formatting.bold}>
          <span className="text-sm font-bold">B</span>
        </ToolButton>
      </div>
      <div className="flex items-center gap-1">
        {(["left", "center", "right"] as const).map((align) => (
          <ToolButton key={align} onClick={() => onFormat({ align })} title={t(`inspector.align.${align}`)} active={formatting.align === align}>
            <AlignGlyph align={align} />
          </ToolButton>
        ))}
        <span className="mx-1 h-5 w-px bg-(--tapiz-card-border)" />
        <SpacingMenu
          icon={<AlignJustify size={15} />}
          title={t("inspector.lineHeight")}
          presets={LINE_HEIGHTS}
          value={element.lineHeight ?? DEFAULT_LINE_HEIGHT}
          onChange={(lineHeight) => onSpacing({ lineHeight })}
          onOpenCustom={() => setSpacingOpen(true)}
        />
        <SpacingMenu
          icon={<ChevronsLeftRight size={15} />}
          title={t("inspector.letterSpacing")}
          presets={TRACKING.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
          value={element.letterSpacing ?? 0}
          onChange={(letterSpacing) => onSpacing({ letterSpacing })}
          onOpenCustom={() => setSpacingOpen(true)}
        />
      </div>
      {spacingOpen ? (
        <SpacingDialog
          lineHeight={element.lineHeight ?? DEFAULT_LINE_HEIGHT}
          letterSpacing={element.letterSpacing ?? 0}
          onApply={({ lineHeight, letterSpacing }) => onSpacing({ lineHeight, letterSpacing })}
          onClose={() => setSpacingOpen(false)}
        />
      ) : null}
    </InspectorSection>
  );
}
