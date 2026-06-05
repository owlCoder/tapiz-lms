import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { applyCaseTransform, type CaseTransform } from "./editor/caseTransform";
import { TableInsertPicker } from "./editor/TableInsertPicker";

interface ToolbarButtonProps {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ active, onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="w-8 h-8 flex items-center justify-center text-xs font-medium rounded-sm transition-colors"
      style={{
        color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
        background: active ? "rgba(94,231,255,0.12)" : "transparent",
        border: active ? "1px solid rgba(94,231,255,0.22)" : "1px solid transparent",
      }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-4 mx-0.5" style={{ background: "var(--color-border-hi)" }} />;
}

function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex items-center gap-0.5 px-1 py-0.5 rounded-sm"
      style={{ background: "color-mix(in srgb, var(--color-ink-200) 82%, transparent)" }}
    >
      {children}
    </div>
  );
}

interface ToolbarSelectProps<T extends string> {
  value: T;
  title: string;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  width?: number;
}

function ToolbarSelect<T extends string>({ value, title, onChange, options, width = 96 }: ToolbarSelectProps<T>) {
  return (
    <select
      title={title}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-7 text-xs px-1.5 rounded outline-none"
      style={{
        width,
        color: "var(--color-txt-2)",
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border-hi)",
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} style={{ background: "var(--color-ink-300)" }}>{o.label}</option>
      ))}
    </select>
  );
}

/** A color swatch button backed by a hidden native color input. */
function ColorControl({ title, value, glyph, onPick }: {
  title: string; value: string; glyph: string; onPick: (hex: string) => void;
}) {
  return (
    <label
      title={title}
      className="w-7 h-7 flex flex-col items-center justify-center cursor-pointer transition-colors"
      style={{ color: "var(--color-txt-3)" }}
    >
      <span className="text-xs leading-none">{glyph}</span>
      <span className="w-4 h-1 mt-0.5 rounded-sm" style={{ background: value }} />
      <input
        type="color"
        value={value}
        onChange={(e) => onPick(e.target.value)}
        className="sr-only"
      />
    </label>
  );
}

function ResetColorButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="h-8 px-2 rounded-sm text-[11px] font-semibold transition-colors"
      style={{
        color: "#111827",
        background: "#ffffff",
        border: "1px solid var(--color-border-hi)",
      }}
    >
      A
    </button>
  );
}

const FONT_FAMILIES = ["DejaVu Sans", "Arial", "Times New Roman", "Georgia", "Courier New"];
const FONT_SIZES = [10, 11, 12, 14, 16, 18, 24, 32];
const CASE_TRANSFORMS: CaseTransform[] = ["upper", "lower", "title", "sentence"];

interface Props {
  editor: Editor;
  onImageClick: () => void;
}

/** Word-like toolbar: text style, color/highlight, font family/size, sub/sup, alignment, indent, lists, table. */
export function DocumentToolbar({ editor, onImageClick }: Props) {
  const { t } = useTranslation("documents");
  const [tablePickerOpen, setTablePickerOpen] = useState(false);

  const currentFontFamily = (editor.getAttributes("textStyle").fontFamily as string) || "";
  const currentFontSize = (editor.getAttributes("textStyle").fontSize as string) || "";
  const currentColor = (editor.getAttributes("textStyle").color as string) || "#111827";
  const currentHighlight = (editor.getAttributes("highlight").color as string) || "#fff3bf";

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-2 flex-wrap sticky top-0 z-10"
      style={{
        borderBottom: "1px solid var(--color-border)",
        background: "linear-gradient(180deg, var(--color-ink-300) 0%, color-mix(in srgb, var(--color-ink-300) 88%, var(--color-ink-200)) 100%)",
      }}
    >
      <ToolbarGroup>
        <ToolbarSelect
          title={t("editor.fontFamily")}
          value={currentFontFamily || "DejaVu Sans"}
          width={132}
          onChange={(v) => editor.chain().focus().setFontFamily(v).run()}
          options={FONT_FAMILIES.map((f) => ({ value: f, label: f }))}
        />
        <ToolbarSelect
          title={t("editor.fontSize")}
          value={(currentFontSize.replace("px", "") || "15")}
          width={60}
          onChange={(v) => editor.chain().focus().setFontSize(`${v}px`).run()}
          options={FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
        />
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarButton active={editor.isActive("heading", { level: 1 })} title={t("editor.heading1")}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</ToolbarButton>
        <ToolbarButton active={editor.isActive("heading", { level: 2 })} title={t("editor.heading2")}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
        <ToolbarButton active={editor.isActive("heading", { level: 3 })} title={t("editor.heading3")}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarButton active={editor.isActive("bold")} title={t("editor.bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}><span className="font-bold">B</span></ToolbarButton>
        <ToolbarButton active={editor.isActive("italic")} title={t("editor.italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}><span className="italic">I</span></ToolbarButton>
        <ToolbarButton active={editor.isActive("underline")} title={t("editor.underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}><span className="underline">U</span></ToolbarButton>
        <Divider />
        <ToolbarButton active={editor.isActive("subscript")} title={t("editor.subscript")}
          onClick={() => editor.chain().focus().toggleSubscript().run()}>x₂</ToolbarButton>
        <ToolbarButton active={editor.isActive("superscript")} title={t("editor.superscript")}
          onClick={() => editor.chain().focus().toggleSuperscript().run()}>x²</ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ResetColorButton title={t("editor.textColor")} onClick={() => editor.chain().focus().setColor("#111827").run()} />
        <ColorControl title={t("editor.textColor")} glyph="A" value={currentColor}
          onPick={(hex) => editor.chain().focus().setColor(hex).run()} />
        <ColorControl title={t("editor.highlight")} glyph="▌" value={currentHighlight}
          onPick={(hex) => editor.chain().focus().toggleHighlight({ color: hex }).run()} />
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarButton active={editor.isActive({ textAlign: "left" })} title={t("editor.alignLeft")}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}>⯇</ToolbarButton>
        <ToolbarButton active={editor.isActive({ textAlign: "center" })} title={t("editor.alignCenter")}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}>≡</ToolbarButton>
        <ToolbarButton active={editor.isActive({ textAlign: "right" })} title={t("editor.alignRight")}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}>⯈</ToolbarButton>
        <ToolbarButton active={editor.isActive({ textAlign: "justify" })} title={t("editor.alignJustify")}
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}>☰</ToolbarButton>
        <Divider />
        <ToolbarButton title={t("editor.outdent")}
          onClick={() => editor.chain().focus().outdent().run()}>⇤</ToolbarButton>
        <ToolbarButton title={t("editor.indent")}
          onClick={() => editor.chain().focus().indent().run()}>⇥</ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarButton active={editor.isActive("bulletList")} title={t("editor.bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}>•≡</ToolbarButton>
        <ToolbarButton active={editor.isActive("orderedList")} title={t("editor.orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}>1≡</ToolbarButton>
        <ToolbarButton active={editor.isActive("blockquote")} title={t("editor.blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}>❝</ToolbarButton>
        <ToolbarButton title={t("editor.horizontalRule")}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}>―</ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarSelect
          title={t("editor.caseTransform")}
          value={"" as CaseTransform | ""}
          width={96}
          onChange={(v) => { if (v) applyCaseTransform(editor, v as CaseTransform); }}
          options={[
            { value: "", label: t("editor.case") },
            ...CASE_TRANSFORMS.map((c) => ({ value: c, label: t(`editor.case_${c}`) })),
          ]}
        />
      </ToolbarGroup>

      <ToolbarGroup>
        <div className="relative">
          <ToolbarButton active={tablePickerOpen} title={t("editor.table")}
            onClick={() => setTablePickerOpen((o) => !o)}>⊞</ToolbarButton>
          {tablePickerOpen && (
            <TableInsertPicker
              onClose={() => setTablePickerOpen(false)}
              onPick={(rows, cols) => {
                editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
                setTablePickerOpen(false);
              }}
            />
          )}
        </div>
        <ToolbarButton title={t("editor.image")} onClick={onImageClick}>🖼</ToolbarButton>
      </ToolbarGroup>

      <ToolbarGroup>
        <ToolbarButton title={t("editor.undo")} onClick={() => editor.chain().focus().undo().run()}>↩</ToolbarButton>
        <ToolbarButton title={t("editor.redo")} onClick={() => editor.chain().focus().redo().run()}>↪</ToolbarButton>
      </ToolbarGroup>
    </div>
  );
}
