import { useEffect, useReducer, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { applyCaseTransform, type CaseTransform } from "./editor/caseTransform";
import { TableInsertPicker } from "./editor/TableInsertPicker";

/* ── Building blocks ─────────────────────────────────────────────────────── */

interface ToolbarButtonProps {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

/** Square 24px ribbon button — the Word "small icon" command size. */
function ToolbarButton({ active, disabled, onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="flex h-6 w-6 items-center justify-center rounded-sm text-xs font-medium transition-colors"
      style={{
        color: disabled ? "var(--color-txt-4)" : active ? "var(--color-primary-300)" : "var(--color-txt-2)",
        background: active ? "color-mix(in srgb, var(--color-primary-300) 12%, transparent)" : "transparent",
        border: active ? "1px solid color-mix(in srgb, var(--color-primary-300) 26%, transparent)" : "1px solid transparent",
      }}
    >
      {children}
    </button>
  );
}

/** A vertical group: top rows of controls + centered group label, with a right divider. */
function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-between px-2 py-1" style={{ borderRight: "1px solid var(--color-border)" }}>
      <div className="flex flex-1 flex-col justify-center gap-1">{children}</div>
      <div className="pt-1 text-center text-[8px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-txt-4)" }}>
        {label}
      </div>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>;
}

/* ── Icons (lucide-style: 24-grid, fill none, currentColor) ──────────────── */

type IconProps = { size?: number };
function svg(size: number, children: React.ReactNode) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const ScissorsIcon = ({ size = 15 }: IconProps) => svg(size, <><circle cx="6" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><path d="M20 4 8.1 16M14.5 14.5 20 20M8 7.7l6 6.3" /></>);
const PaintbrushIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M14.5 3.5 20.5 9.5 12 18l-3-3 8.5-8.5" /><path d="M9 15c-1.7.3-2.7 1.3-3 3.5C8 18.2 9 17.2 9 15Z" /></>);
const PilcrowIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M13 4v16M17 4v16M17 4H9.5a4.5 4.5 0 0 0 0 9H13" />);
const ListBulletIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" /></>);
const ListOrderedIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M10 6h10M10 12h10M10 18h10M4 4.5 5 4v3.5M3.5 7.5h1.8" /><path d="M3.5 14.5c0-.8.6-1.2 1.2-1.2s1.1.4 1.1 1.1c0 1.1-2.3 1.4-2.3 2.9h2.4" strokeWidth="1.4" /></>);
const QuoteIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M9 7c-2 .8-3 2.4-3 4.7V17h5v-5H7.5c0-1.5.6-2.4 1.8-3L9 7Zm9 0c-2 .8-3 2.4-3 4.7V17h5v-5h-2.5c0-1.5.6-2.4 1.8-3L18 7Z" />);
const AlignLeftIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />);
const AlignCenterIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />);
const AlignRightIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />);
const AlignJustifyIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />);
const IndentIncIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3" />);
const IndentDecIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3" />);
const RuleIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 12h16" />);
const TableIcon = ({ size = 15 }: IconProps) => svg(size, <><rect x="4" y="5" width="16" height="14" rx="1" /><path d="M4 10h16M4 14.5h16M10 5v14M15 5v14" /></>);
const ImageIcon = ({ size = 15 }: IconProps) => svg(size, <><rect x="4" y="5" width="16" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.4" /><path d="m5 17 4-4 3 3 3-3 4 4" /></>);
const GrowFontIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M3 17 7 7l4 10M4.3 14h5.4" /><path d="M17 8v8M13 12h8" strokeWidth="1.5" /></>);
const ShrinkFontIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M3 17 7 7l4 10M4.3 14h5.4" /><path d="M13 12h8" strokeWidth="1.5" /></>);

function CaseGlyph() {
  return <span className="inline-flex items-baseline leading-none"><span className="text-[13px]">A</span><span className="text-[10px]">a</span></span>;
}

/* ── Clipboard ───────────────────────────────────────────────────────────── */

function PasteButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      disabled
      title={label}
      className="flex h-13 w-12 flex-col items-center justify-center gap-1 rounded-sm border"
      style={{
        color: "var(--color-txt-1)",
        borderColor: "var(--color-border)",
        background: "var(--color-ink-300)",
      }}
    >
      <Icon.Clipboard size={20} style={{ color: "var(--color-primary-300)" }} />
      <span className="text-[9px] leading-none">{label}</span>
    </button>
  );
}

function ClipboardActionButton({ title, label, disabled, onClick, children }: {
  title: string; label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center gap-1 rounded-sm px-1 py-0.5 text-[10px] leading-none transition-colors"
      style={{ color: disabled ? "var(--color-txt-4)" : "var(--color-txt-2)", background: "transparent" }}
    >
      <span className="inline-flex h-4 w-4 items-center justify-center">{children}</span>
      <span>{label}</span>
    </button>
  );
}

/* ── Selects & color ─────────────────────────────────────────────────────── */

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
      className="h-6 rounded-sm px-1 text-xs outline-none"
      style={{ width, color: "var(--color-txt-1)", background: "var(--color-ink-400)", border: "1px solid var(--color-border)" }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

/** Letter glyph with an editable color swatch underneath — Word's font/highlight color split control. */
function ColorControl({ title, value, glyph, onPick }: { title: string; value: string; glyph: React.ReactNode; onPick: (hex: string) => void }) {
  return (
    <label title={title} className="flex h-6 w-6 cursor-pointer flex-col items-center justify-center rounded-sm" style={{ color: "var(--color-txt-2)" }}>
      <span className="text-[13px] font-semibold leading-none">{glyph}</span>
      <span className="mt-0.5 h-1 w-4 rounded-sm" style={{ background: value }} />
      <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="sr-only" />
    </label>
  );
}

/* ── Data ────────────────────────────────────────────────────────────────── */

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
  const tableBtnRef = useRef<HTMLButtonElement | null>(null);
  const [tableAnchor, setTableAnchor] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const openTablePicker = () => {
    const rect = tableBtnRef.current?.getBoundingClientRect();
    if (rect) setTableAnchor({ top: rect.bottom + 4, left: rect.left });
    setTablePickerOpen((o) => !o);
  };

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

  const getSelectedText = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty) return "";
    return editor.state.doc.textBetween(from, to, "\n");
  };

  const copySelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) return showToast(t("editor.noSelection"), false);
    try {
      await navigator.clipboard.writeText(text);
      showToast(t("editor.copyDone"), true);
    } catch {
      showToast(t("editor.clipboardError"), false);
    }
  };

  const cutSelection = async () => {
    const text = getSelectedText();
    if (!text.trim()) return showToast(t("editor.noSelection"), false);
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
      className="flex items-stretch overflow-x-auto px-1 py-1"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
    >
      {mode === "home" && (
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
              <ToolbarButton active={editor.isActive("subscript")} title={t("editor.subscript")} onClick={() => editor.chain().focus().toggleSubscript().run()}><span className="leading-none">x<sub className="text-[8px]">2</sub></span></ToolbarButton>
              <ToolbarButton active={editor.isActive("superscript")} title={t("editor.superscript")} onClick={() => editor.chain().focus().toggleSuperscript().run()}><span className="leading-none">x<sup className="text-[8px]">2</sup></span></ToolbarButton>
              <span className="mx-0.5 h-5 w-px self-center" style={{ background: "var(--color-border)" }} />
              <ColorControl title={t("editor.highlight")} glyph={<span style={{ background: "color-mix(in srgb, #facc15 60%, transparent)" }} className="px-0.5">▌</span>} value={currentHighlight} onPick={(hex) => editor.chain().focus().toggleHighlight({ color: hex }).run()} />
              <ColorControl title={t("editor.textColor")} glyph="A" value={currentColor} onPick={(hex) => editor.chain().focus().setColor(hex).run()} />
            </Row>
          </RibbonGroup>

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
      )}

      {mode === "insert" && (
        <>
          {/* Tables */}
          <RibbonGroup label={t("editor.table")}>
            <div className="relative flex h-full items-center">
              <button
                ref={tableBtnRef}
                type="button"
                title={t("editor.table")}
                onClick={openTablePicker}
                className="flex h-13 w-12 flex-col items-center justify-center gap-1 rounded-sm border"
                style={{ color: "var(--color-txt-1)", borderColor: "var(--color-border)", background: tablePickerOpen ? "var(--color-ink-400)" : "var(--color-ink-300)" }}
              >
                <TableIcon size={22} />
                <span className="text-[9px] leading-none">{t("editor.table")}</span>
              </button>
              {tablePickerOpen && (
                <TableInsertPicker
                  anchor={tableAnchor}
                  onClose={() => setTablePickerOpen(false)}
                  onPick={(rows, cols) => {
                    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
                    setTablePickerOpen(false);
                  }}
                />
              )}
            </div>
          </RibbonGroup>

          {/* Illustrations */}
          <RibbonGroup label={t("editor.image")}>
            <div className="flex h-full items-center">
              <button
                type="button"
                title={t("editor.image")}
                onClick={onImageClick}
                className="flex h-13 w-12 flex-col items-center justify-center gap-1 rounded-sm border"
                style={{ color: "var(--color-txt-1)", borderColor: "var(--color-border)", background: "var(--color-ink-300)" }}
              >
                <ImageIcon size={22} />
                <span className="text-[9px] leading-none">{t("editor.image")}</span>
              </button>
            </div>
          </RibbonGroup>

          {/* Text tools */}
          <RibbonGroup label={t("editor.groupText")}>
            <div className="flex h-full items-center gap-1">
              <ToolbarButton title={t("editor.horizontalRule")} onClick={() => editor.chain().focus().setHorizontalRule().run()}><RuleIcon /></ToolbarButton>
              <ToolbarSelect
                title={t("editor.caseTransform")}
                value={""}
                width={120}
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
