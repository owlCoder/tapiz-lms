import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import {
  AlignCenterIcon, AlignJustifyIcon, AlignLeftIcon, AlignRightIcon, IndentDecIcon, IndentIncIcon, ListBulletIcon, ListOrderedIcon,
} from "../editor/editorIcons";

/** Lists and indents above, alignment below. */
export function ParagraphGroup({ editor }: { editor: Editor }) {
  const { t } = useTranslation("documents");
  const run = () => editor.chain().focus();
  return (
    <RibbonGroup label={t("word.group.paragraph")}>
      <div className="flex flex-col gap-1">
        <div className="flex gap-0.5">
          <ToolButton title={t("editor.bulletList")} active={editor.isActive("bulletList")} onClick={() => run().toggleBulletList().run()}><ListBulletIcon /></ToolButton>
          <ToolButton title={t("editor.orderedList")} active={editor.isActive("orderedList")} onClick={() => run().toggleOrderedList().run()}><ListOrderedIcon /></ToolButton>
          <ToolButton title={t("editor.outdent")} onClick={() => run().outdent().run()}><IndentDecIcon /></ToolButton>
          <ToolButton title={t("editor.indent")} onClick={() => run().indent().run()}><IndentIncIcon /></ToolButton>
        </div>
        <div className="flex gap-0.5">
          <ToolButton title={t("editor.alignLeft")} active={editor.isActive({ textAlign: "left" })} onClick={() => run().setTextAlign("left").run()}><AlignLeftIcon /></ToolButton>
          <ToolButton title={t("editor.alignCenter")} active={editor.isActive({ textAlign: "center" })} onClick={() => run().setTextAlign("center").run()}><AlignCenterIcon /></ToolButton>
          <ToolButton title={t("editor.alignRight")} active={editor.isActive({ textAlign: "right" })} onClick={() => run().setTextAlign("right").run()}><AlignRightIcon /></ToolButton>
          <ToolButton title={t("editor.alignJustify")} active={editor.isActive({ textAlign: "justify" })} onClick={() => run().setTextAlign("justify").run()}><AlignJustifyIcon /></ToolButton>
        </div>
      </div>
    </RibbonGroup>
  );
}
