import { useTranslation } from "react-i18next";
import { Select } from "@tapizlabs/ui";
import { ColorMenu } from "../../../../shared/components/ui/ColorMenu";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import { DECK_FONT_CATEGORY_ORDER, deckFontsByCategory, isDeckFontId } from "../../templates/deckFonts";
import { textFormattingOf } from "../editor/textElementFormat";
import type { useDeckEditorManager } from "../editor/useDeckEditorManager";
import { useSelectionFormatting } from "../editor/useSelectionFormatting";
import { AlignGlyph } from "../toolbar/slide-toolbar/ToolbarPrimitives";

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 54, 60, 66, 72, 88, 96, 130, 160, 200];
const COLORS = ["#17162f", "#ffffff", "#dff7eb", "#ebe6ff", "#6757d9", "#ffe47a", "#ffddd3", "#f0645a", "#247a61", "#2c61b7", "#111827", "#f7f1e3"];

/** Typeface, size and alignment of the selected text boxes; greyed out until one is selected. */
export function FontGroup({ editor }: { editor: ReturnType<typeof useDeckEditorManager> }) {
  const { t } = useTranslation("slides");
  const { texts, format, color } = useSelectionFormatting(editor);
  const first = texts[0];
  const formatting = first ? textFormattingOf(first) : null;
  const family = formatting?.fontFamily ?? "";
  const size = formatting?.fontSize ?? 24;

  return (
    <RibbonGroup label={t("ribbon.font")}>
      <div className={`flex flex-col gap-1 ${first ? "" : "pointer-events-none opacity-40"}`} inert={!first}>
        <div className="flex gap-1">
          <div className="w-36">
            <Select className="h-8 py-0 text-xs" aria-label={t("inspector.font")} value={family} onChange={(event) => format({ fontFamily: event.target.value })}>
              {DECK_FONT_CATEGORY_ORDER.map((category) => (
                <optgroup key={category} label={t(`inspector.fontCategory.${category}`)}>
                  {deckFontsByCategory(category).map((font) => <option key={font.id} value={font.id} style={{ fontFamily: font.stack }}>{font.id}</option>)}
                </optgroup>
              ))}
              {family && !isDeckFontId(family) ? <option value={family}>{family}</option> : null}
            </Select>
          </div>
          <div className="w-18">
            <Select className="h-8 py-0 text-xs" aria-label={t("inspector.fontSize")} value={String(size)} onChange={(event) => format({ fontSize: Number(event.target.value) })}>
              {(FONT_SIZES.includes(size) ? FONT_SIZES : [...FONT_SIZES, size].sort((a, b) => a - b)).map((value) => <option key={value} value={String(value)}>{value}</option>)}
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <ToolButton title={t("inspector.bold")} active={formatting?.bold} onClick={() => format({ bold: !formatting?.bold })}><span className="font-bold">B</span></ToolButton>
          <ColorMenu title={t("inspector.textColor")} glyph="A" value={formatting?.color ?? null} colors={COLORS} clearLabel={t("ribbon.defaultColor")} onPick={(next) => color(next ?? "#17162f")} />
          <span className="mx-1 h-5 w-px bg-(--tapiz-card-border)" />
          {(["left", "center", "right"] as const).map((align) => (
            <ToolButton key={align} title={t(`inspector.align.${align}`)} active={formatting?.align === align} onClick={() => format({ align })}>
              <AlignGlyph align={align} />
            </ToolButton>
          ))}
        </div>
      </div>
    </RibbonGroup>
  );
}
