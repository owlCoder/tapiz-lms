import { useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { applyCaseTransform } from "./caseTransform";
import { useClipboardActions } from "./useClipboardActions";
import {
  RibbonGroup, RibbonSeparator, Row, ToolbarButton, ToolbarSelect, ColorControl,
  PasteButton, ClipboardActionButton,
  ScissorsIcon, PaintbrushIcon, PilcrowIcon, ListBulletIcon, ListOrderedIcon,
  QuoteIcon, AlignLeftIcon, AlignCenterIcon, AlignRightIcon, AlignJustifyIcon,
  IndentIncIcon, IndentDecIcon, RuleIcon, GrowFontIcon, ShrinkFontIcon, CaseGlyph,
} from "./ribbonPrimitives";
import * as Icon from "@tapizlabs/ui";

const FONT_FAMILIES = ["DejaVu Sans", "Arial", "Times New Roman", "Georgia", "Courier New"];
const FONT_SIZES = [
  8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36,
  40, 44, 48, 54, 60, 66, 72, 80, 88, 96, 104, 112, 120, 128,
];

interface Props {
  editor: Editor;
}

export function HomeRibbon({ editor }: Props) {
  const { t } = useTranslation("documents");
  const { copySelection, cutSelection } = useClipboardActions(editor);

  // Tiptap mutates state outside React; subscribe so active states (bold, alignment…) stay live.
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    editor.on("transaction", force);
    editor.on("selectionUpdate", force);
    return () => {
      editor.off("transaction", force);
      editor.off("selectionUpdate", force);
    };
  }, [editor]);

  const currentFontFamily = (editor.getAttributes("textStyle").fontFamily as string) || "";
  const currentFontSize = (editor.getAttributes("textStyle").fontSize as string) || "";
  const currentColor = (editor.getAttributes("textStyle").color as string) || "#111827";
  const currentHighlight = (editor.getAttributes("highlight").color as string) || "#fff3bf";

  const clearFormatting = () => editor.chain().focus().unsetAllMarks().clearNodes().run();

  return (
    <>
      {/* Clipboard */}
      <RibbonGroup label={t("editor.groupClipboard")}>
        <div className="flex items-stretch gap-1">
          <PasteButton label={t("editor.paste")} />
          <div className="flex flex-col justify-center gap-0.5">
            <ClipboardActionButton title={t("editor.cut")} label={t("editor.cut")} onClick={() => { void cutSelection(); }}><ScissorsIcon size={14} /></ClipboardActionButton>
            <ClipboardActionButton title={t("editor.copy")} label={t("editor.copy")} onClick={() => { void copySelection(); }}><Icon.Copy size={14} /></ClipboardActionButton>
            <ClipboardActionButton title={t("editor.clearFormatting")} label={t("editor.clearFormatting")} onClick={clearFormatting}><PaintbrushIcon size={14} /></ClipboardActionButton>
          </div>
        </div>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Font */}
      <RibbonGroup label={t("editor.groupFont")}>
        <Row>
          <ToolbarSelect
            title={t("editor.fontFamily")}
            value={currentFontFamily || "DejaVu Sans"}
            width={150}
            onChange={(v) => editor.chain().focus().setFontFamily(v).run()}
            options={FONT_FAMILIES.map((f) => ({ value: f, label: f }))}
          />
          <ToolbarSelect
            title={t("editor.fontSize")}
            value={currentFontSize.replace("px", "") || "12"}
            width={58}
            onChange={(v) => editor.chain().focus().setFontSize(`${v}px`).run()}
            options={FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
          />
          <ToolbarButton title={t("editor.heading1")} active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><GrowFontIcon /></ToolbarButton>
          <ToolbarButton title={t("editor.heading2")} active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><ShrinkFontIcon /></ToolbarButton>
          <ToolbarButton title={t("editor.caseTransform")} onClick={() => applyCaseTransform(editor, "upper")}><CaseGlyph /></ToolbarButton>
          <ToolbarButton title={t("editor.clearFormatting")} onClick={clearFormatting}><PaintbrushIcon /></ToolbarButton>
        </Row>
        <Row>
          <ToolbarButton active={editor.isActive("bold")} title={t("editor.bold")} onClick={() => editor.chain().focus().toggleBold().run()}><span className="font-bold">B</span></ToolbarButton>
          <ToolbarButton active={editor.isActive("italic")} title={t("editor.italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><span className="italic font-serif">I</span></ToolbarButton>
          <ToolbarButton active={editor.isActive("underline")} title={t("editor.underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><span className="underline">U</span></ToolbarButton>
          <ToolbarButton active={editor.isActive("subscript")} title={t("editor.subscript")} onClick={() => editor.chain().focus().toggleSubscript().run()}><span className="leading-none">x<sub className="text-[0.5rem]">2</sub></span></ToolbarButton>
          <ToolbarButton active={editor.isActive("superscript")} title={t("editor.superscript")} onClick={() => editor.chain().focus().toggleSuperscript().run()}><span className="leading-none">x<sup className="text-[0.5rem]">2</sup></span></ToolbarButton>
          <span className="mx-0.5 h-5 w-px self-center bg-border" />
          <ColorControl title={t("editor.highlight")} glyph={<span style={{ background: "color-mix(in srgb, #facc15 60%, transparent)" }} className="px-0.5">▌</span>} value={currentHighlight} onPick={(hex) => editor.chain().focus().toggleHighlight({ color: hex }).run()} />
          <ColorControl title={t("editor.textColor")} glyph="A" value={currentColor} onPick={(hex) => editor.chain().focus().setColor(hex).run()} />
        </Row>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Paragraph */}
      <RibbonGroup label={t("editor.groupParagraph")}>
        <Row>
          <ToolbarButton active={editor.isActive("bulletList")} title={t("editor.bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><ListBulletIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive("orderedList")} title={t("editor.orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrderedIcon /></ToolbarButton>
          <ToolbarButton title={t("editor.outdent")} onClick={() => editor.chain().focus().outdent().run()}><IndentDecIcon /></ToolbarButton>
          <ToolbarButton title={t("editor.indent")} onClick={() => editor.chain().focus().indent().run()}><IndentIncIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive("blockquote")} title={t("editor.blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><QuoteIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive("paragraph") && !editor.isActive("bulletList") && !editor.isActive("orderedList")} title={t("editor.groupParagraph")} onClick={() => editor.chain().focus().setParagraph().run()}><PilcrowIcon /></ToolbarButton>
        </Row>
        <Row>
          <ToolbarButton active={editor.isActive({ textAlign: "left" })} title={t("editor.alignLeft")} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeftIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "center" })} title={t("editor.alignCenter")} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenterIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "right" })} title={t("editor.alignRight")} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRightIcon /></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "justify" })} title={t("editor.alignJustify")} onClick={() => editor.chain().focus().setTextAlign("justify").run()}><AlignJustifyIcon /></ToolbarButton>
          <ToolbarButton title={t("editor.horizontalRule")} onClick={() => editor.chain().focus().setHorizontalRule().run()}><RuleIcon /></ToolbarButton>
        </Row>
      </RibbonGroup>
    </>
  );
}
