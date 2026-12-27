import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { ActionMenu, Ellipsis, Select, type ActionMenuItem } from "@tapizlabs/ui";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import { EDITOR_FONT_FAMILIES } from "../../../../shared/constants/editorFonts";
import { applyCaseTransform, type CaseTransform } from "../editor/caseTransform";
import { ColorMenu } from "../../../../shared/components/ui/ColorMenu";

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 88, 96];
const TEXT_COLORS = ["#111827", "#4b5563", "#9ca3af", "#b91c1c", "#c2410c", "#a16207", "#15803d", "#0f766e", "#1d4ed8", "#4338ca", "#7e22ce", "#be185d"];
const HIGHLIGHTS = ["#fff3bf", "#ffd8a8", "#ffc9c9", "#fcc2d7", "#eebefa", "#d0bfff", "#bac8ff", "#a5d8ff", "#99e9f2", "#b2f2bb", "#d8f5a2", "#e9ecef"];
const CASES: CaseTransform[] = ["upper", "lower", "title", "sentence"];

/** Typeface, size and the look of the selected letters, on two lines. */
export function FontGroup({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const run = () => editor.chain().focus();
  const family = (editor.getAttributes("textStyle").fontFamily as string | undefined) || "DejaVu Sans";
  const size = ((editor.getAttributes("textStyle").fontSize as string | undefined) || "12px").replace("px", "");
  const color = (editor.getAttributes("textStyle").color as string | undefined) ?? null;
  const highlight = editor.isActive("highlight") ? ((editor.getAttributes("highlight").color as string | undefined) ?? HIGHLIGHTS[0]!) : null;

  const rare: ActionMenuItem[] = [
    ...CASES.map((mode) => ({ key: mode, label: t(`editor.case_${mode}`), onSelect: () => applyCaseTransform(editor, mode) })),
    { key: "clear", label: t("editor.clearFormatting"), onSelect: () => run().unsetAllMarks().clearNodes().run() },
  ];

  return (
    <RibbonGroup label={t("editor.fontFamily")}>
      <div className="flex flex-col gap-1">
        <div className="flex gap-1">
          <div className="w-36">
            <Select className="h-8 py-0 text-xs" aria-label={t("editor.fontFamily")} value={family} onChange={(event) => run().setFontFamily(event.target.value).run()}>
              {EDITOR_FONT_FAMILIES.map((font) => <option key={font} value={font}>{font}</option>)}
            </Select>
          </div>
          <div className="w-18">
            <Select className="h-8 py-0 text-xs" aria-label={t("editor.fontSize")} value={size} onChange={(event) => run().setFontSize(`${event.target.value}px`).run()}>
              {FONT_SIZES.map((value) => <option key={value} value={String(value)}>{value}</option>)}
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <ToolButton title={t("editor.bold")} active={editor.isActive("bold")} onClick={() => run().toggleBold().run()}><span className="font-bold">B</span></ToolButton>
          <ToolButton title={t("editor.italic")} active={editor.isActive("italic")} onClick={() => run().toggleItalic().run()}><span className="font-serif italic">I</span></ToolButton>
          <ToolButton title={t("editor.underline")} active={editor.isActive("underline")} onClick={() => run().toggleUnderline().run()}><span className="underline">U</span></ToolButton>
          <ToolButton title={t("editor.subscript")} active={editor.isActive("subscript")} onClick={() => run().toggleSubscript().run()}><span>x<sub>2</sub></span></ToolButton>
          <ToolButton title={t("editor.superscript")} active={editor.isActive("superscript")} onClick={() => run().toggleSuperscript().run()}><span>x<sup>2</sup></span></ToolButton>
          <ColorMenu title={t("editor.textColor")} glyph="A" value={color} colors={TEXT_COLORS} clearLabel={t("editor.defaultColor")} onPick={(next) => (next ? run().setColor(next).run() : run().unsetColor().run())} />
          <ColorMenu title={t("editor.highlight")} glyph="▌" value={highlight} colors={HIGHLIGHTS} clearLabel={t("editor.noHighlight")} onPick={(next) => (next ? run().setHighlight({ color: next }).run() : run().unsetHighlight().run())} />
          <ActionMenu label={t("editor.moreFormatting")} icon={<Ellipsis size={16} />} buttonVariant="ghost" buttonIconOnly buttonSize="sm" items={rare} />
        </div>
      </div>
    </RibbonGroup>
  );
}
