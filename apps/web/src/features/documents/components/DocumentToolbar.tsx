import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { applyCaseTransform, type CaseTransform } from "./editor/caseTransform";
import { TableInsertPicker } from "./editor/TableInsertPicker";

interface ToolbarButtonProps {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
  label?: string;
}

function ToolbarButton({ active, disabled, onClick, title, children, wide = false, label }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`${wide ? "min-w-[46px]" : "w-7"} ${label ? "h-auto min-h-7 px-1 py-0.5 flex-col gap-0.5" : "h-7"} flex items-center justify-center text-xs font-medium rounded-sm transition-colors`}
      style={{
        color: disabled ? "var(--color-txt-4)" : active ? "var(--color-primary-300)" : "var(--color-txt-2)",
        background: active ? "color-mix(in srgb, var(--color-primary-300) 10%, transparent)" : "transparent",
        border: active ? "1px solid color-mix(in srgb, var(--color-primary-300) 24%, transparent)" : "1px solid transparent",
      }}
    >
      {children}
      {label && <span className="text-[10px] leading-none">{label}</span>}
    </button>
  );
}

function GroupDivider() {
  return <div className="w-px self-stretch" style={{ background: "var(--color-border)" }} />;
}

function RibbonGroup({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`flex min-h-[74px] min-w-[108px] flex-col justify-between px-2 py-1 ${className}`}
      style={{
        borderRight: "1px solid var(--color-border)",
      }}
    >
      <div className="flex flex-wrap items-start gap-0.5">
        {children}
      </div>
      <div className="pt-0.5 text-[7px] text-center font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-txt-4)" }}>
        {label}
      </div>
    </div>
  );
}

function Glyph({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center justify-center text-[13px] leading-none">{children}</span>;
}

function CutIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M4 3.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0Zm0 7a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0Zm8-8-8 4 8 4M8 4l4 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BrushIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M9.6 2.2 11.8 4.4 6 10.2 3.8 8l5.8-5.8ZM3.4 9l1.6 1.6c-.1 1.1-.8 1.8-2.2 2 .2-1.3.8-2 2-2.1Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <rect x="1.5" y="2" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="4.5" cy="5" r="1" fill="currentColor" />
      <path d="m3 10 2.2-2.4a.8.8 0 0 1 1.2 0L8 9l1.2-1.2a.8.8 0 0 1 1.1 0L12 9.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ClipboardActionButton({
  title,
  label,
  disabled,
  onClick,
  children,
}: {
  title: string;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center gap-1 rounded-sm px-1 py-0.5 text-xs transition-colors"
      style={{
        color: disabled ? "rgba(148,163,184,.35)" : "var(--color-txt-2)",
        background: "transparent",
      }}
    >
      <span className="inline-flex h-4 w-4 items-center justify-center">{children}</span>
      <span className="text-[10px] leading-none">{label}</span>
    </button>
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
      className="h-7 rounded-sm px-2 text-xs outline-none"
      style={{
        width,
        color: "var(--color-txt-1)",
        background: "var(--color-ink-400)",
        border: "1px solid var(--color-border)",
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function ColorControl({ title, value, glyph, onPick }: {
  title: string; value: string; glyph: string; onPick: (hex: string) => void;
}) {
  return (
    <label
      title={title}
      className="flex h-7 w-7 cursor-pointer flex-col items-center justify-center rounded-sm"
      style={{ color: "var(--color-txt-2)" }}
    >
      <span className="text-xs leading-none">{glyph}</span>
      <span className="mt-0.5 h-1 w-4 rounded-sm" style={{ background: value }} />
      <input
        type="color"
        value={value}
        onChange={(e) => onPick(e.target.value)}
        className="sr-only"
      />
    </label>
  );
}

function PasteButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      disabled
      className="flex h-[50px] w-[46px] flex-col items-center justify-center rounded-sm border"
      style={{
        color: "var(--color-txt-1)",
        borderColor: "var(--color-border)",
        background: "color-mix(in srgb, var(--color-ink-400) 88%, transparent)",
      }}
    >
      <Icon.Clipboard size={18} style={{ color: "var(--color-primary-300)" }} />
      <span className="mt-1 text-[9px] leading-none">{label}</span>
    </button>
  );
}

const FONT_FAMILIES = ["DejaVu Sans", "Arial", "Times New Roman", "Georgia", "Courier New"];
const FONT_SIZES = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32];
const CASE_TRANSFORMS: CaseTransform[] = ["upper", "lower", "title", "sentence"];

interface Props {
  editor: Editor;
  onImageClick: () => void;
  mode: "home" | "insert";
}

export function DocumentToolbar({ editor, onImageClick, mode }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const [tablePickerOpen, setTablePickerOpen] = useState(false);

  const currentFontFamily = (editor.getAttributes("textStyle").fontFamily as string) || "";
  const currentFontSize = (editor.getAttributes("textStyle").fontSize as string) || "";
  const currentColor = (editor.getAttributes("textStyle").color as string) || "#111827";
  const currentHighlight = (editor.getAttributes("highlight").color as string) || "#fff3bf";

  const getSelectedText = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty) return "";
    return editor.state.doc.textBetween(from, to, "\n");
  };

  const copySelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) {
      showToast(t("editor.noSelection"), false);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(t("editor.copyDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const cutSelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) {
      showToast(t("editor.noSelection"), false);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      editor.chain().focus().deleteSelection().run();
      showToast(t("editor.cutDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const clearFormatting = () => {
    editor.chain().focus().unsetAllMarks().clearNodes().run();
    showToast(t("editor.clearFormattingDone"), true);
  };

  return (
    <div
      className="flex flex-wrap items-stretch gap-0 overflow-x-auto px-1 py-1"
      style={{
        borderBottom: "1px solid var(--color-border)",
        background: "var(--color-ink-200)",
      }}
    >
      {mode === "home" && (
        <>
      <RibbonGroup label={t("editor.groupClipboard")} className="min-w-[168px] flex-[0.82]">
        <div className="flex items-start gap-1.5">
          <PasteButton label={t("editor.paste")} />
          <div className="grid flex-1 grid-cols-1 gap-0.5 pt-0.5">
            <ClipboardActionButton title={t("editor.cut")} label={t("editor.cut")} onClick={() => { void cutSelection(); }}>
              <CutIcon />
            </ClipboardActionButton>
            <ClipboardActionButton title={t("editor.copy")} label={t("editor.copy")} onClick={() => { void copySelection(); }}>
              <Icon.Copy size={13} />
            </ClipboardActionButton>
            <ClipboardActionButton title={t("editor.clearFormatting")} label={t("editor.clearFormatting")} onClick={clearFormatting}>
              <BrushIcon />
            </ClipboardActionButton>
          </div>
        </div>
      </RibbonGroup>

      <RibbonGroup label={t("editor.groupFont")} className="min-w-[420px] flex-[2.5]">
        <div className="flex flex-wrap items-center gap-0.5 w-full">
          <ToolbarSelect
            title={t("editor.fontFamily")}
            value={currentFontFamily || "DejaVu Sans"}
            width={156}
            onChange={(v) => editor.chain().focus().setFontFamily(v).run()}
            options={FONT_FAMILIES.map((f) => ({ value: f, label: f }))}
          />
          <ToolbarSelect
            title={t("editor.fontSize")}
            value={currentFontSize.replace("px", "") || "15"}
            width={88}
            onChange={(v) => editor.chain().focus().setFontSize(`${v}px`).run()}
            options={FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
          />
          <ToolbarButton title={t("editor.heading1")} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Glyph>A+</Glyph></ToolbarButton>
          <ToolbarButton title={t("editor.heading2")} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Glyph>A-</Glyph></ToolbarButton>
          <ToolbarButton title={t("editor.subscript")} onClick={() => editor.chain().focus().toggleSubscript().run()}><Glyph>x₂</Glyph></ToolbarButton>
          <ToolbarButton title={t("editor.superscript")} onClick={() => editor.chain().focus().toggleSuperscript().run()}><Glyph>x²</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 1 })} title={t("editor.heading1")} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 2 })} title={t("editor.heading2")} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 3 })} title={t("editor.heading3")} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 4 })} title={t("editor.heading4")} onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}>H4</ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 5 })} title={t("editor.heading5")} onClick={() => editor.chain().focus().toggleHeading({ level: 5 }).run()}>H5</ToolbarButton>
          <ToolbarButton active={editor.isActive("heading", { level: 6 })} title={t("editor.heading6")} onClick={() => editor.chain().focus().toggleHeading({ level: 6 }).run()}>H6</ToolbarButton>
          <ToolbarButton active={editor.isActive("bold")} title={t("editor.bold")} onClick={() => editor.chain().focus().toggleBold().run()}><span className="font-bold">B</span></ToolbarButton>
          <ToolbarButton active={editor.isActive("italic")} title={t("editor.italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><span className="italic">I</span></ToolbarButton>
          <ToolbarButton active={editor.isActive("underline")} title={t("editor.underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><span className="underline">U</span></ToolbarButton>
          <ColorControl title={t("editor.textColor")} glyph="A" value={currentColor} onPick={(hex) => editor.chain().focus().setColor(hex).run()} />
          <ColorControl title={t("editor.highlight")} glyph="▌" value={currentHighlight} onPick={(hex) => editor.chain().focus().toggleHighlight({ color: hex }).run()} />
          <ToolbarButton title={t("editor.caseTransform")} onClick={() => applyCaseTransform(editor, "upper")}>Aa</ToolbarButton>
        </div>
      </RibbonGroup>
        </>
      )}

      {mode === "insert" && (
        <>
      <RibbonGroup label={t("editor.groupParagraph")} className="min-w-[236px] flex-[1.7]">
        <div className="flex items-center gap-0.5">
          <ToolbarButton active={editor.isActive("bulletList")} title={t("editor.bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><Glyph>•≡</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive("orderedList")} title={t("editor.orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><Glyph>1≡</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive("blockquote")} title={t("editor.blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Glyph>"</Glyph></ToolbarButton>
          <GroupDivider />
          <ToolbarButton active={editor.isActive({ textAlign: "left" })} title={t("editor.alignLeft")} onClick={() => editor.chain().focus().setTextAlign("left").run()}><Glyph>≡</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "center" })} title={t("editor.alignCenter")} onClick={() => editor.chain().focus().setTextAlign("center").run()}><Glyph>≣</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "right" })} title={t("editor.alignRight")} onClick={() => editor.chain().focus().setTextAlign("right").run()}><Glyph>≡</Glyph></ToolbarButton>
          <ToolbarButton active={editor.isActive({ textAlign: "justify" })} title={t("editor.alignJustify")} onClick={() => editor.chain().focus().setTextAlign("justify").run()}><Glyph>▤</Glyph></ToolbarButton>
        </div>
        <div className="flex items-center gap-0.5">
          <ToolbarButton title={t("editor.outdent")} onClick={() => editor.chain().focus().outdent().run()}><Glyph>⇤</Glyph></ToolbarButton>
          <ToolbarButton title={t("editor.indent")} onClick={() => editor.chain().focus().indent().run()}><Glyph>⇥</Glyph></ToolbarButton>
          <ToolbarButton title={t("editor.horizontalRule")} onClick={() => editor.chain().focus().setHorizontalRule().run()}><Glyph>―</Glyph></ToolbarButton>
        </div>
      </RibbonGroup>

      <RibbonGroup label={t("editor.groupInsert")} className="min-w-[172px] flex-[0.88]">
        <div className="flex items-center gap-0.5">
          <div className="relative">
            <ToolbarButton active={tablePickerOpen} title={t("editor.table")} onClick={() => setTablePickerOpen((o) => !o)}><Glyph>⊞</Glyph></ToolbarButton>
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
          <ToolbarButton title={t("editor.image")} onClick={onImageClick}><ImageIcon /></ToolbarButton>
          <ToolbarSelect
            title={t("editor.caseTransform")}
            value={""}
            width={112}
            onChange={(v) => { if (v) applyCaseTransform(editor, v as CaseTransform); }}
            options={[
              { value: "", label: t("editor.case") },
              ...CASE_TRANSFORMS.map((c) => ({ value: c, label: t(`editor.case_${c}`) })),
            ]}
          />
        </div>
      </RibbonGroup>
        </>
      )}
    </div>
  );
}
