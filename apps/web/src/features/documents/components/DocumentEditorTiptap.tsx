import { useEditor, EditorContent, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { TextStyle, FontSize, FontFamily, Color } from "@tiptap/extension-text-style";
import { Highlight } from "@tiptap/extension-highlight";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TextAlign } from "@tiptap/extension-text-align";
import { useEffect, useRef } from "react";
import { Indent } from "./editor/indentExtension";
import "./editor/documentSheet.css";
import { useTranslation } from "react-i18next";
import { useToast } from "../../../shared/hooks/useToast";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import { DocumentToolbar } from "./DocumentToolbar";
import { usePageCount } from "../hooks/usePageCount";
import { DocumentPageFrame } from "./editor/DocumentPageFrame";

// A4 geometry in CSS px (96 dpi: 1mm = 3.7795px). Content height = page height minus top+bottom margins.
const MM = 3.779528;
const PAGE_MARGIN_TOP_MM = 30;    // leaves room for the header band
const PAGE_MARGIN_BOTTOM_MM = 22; // leaves room for the footer band
const PAGE_CONTENT_PX = (297 - PAGE_MARGIN_TOP_MM - PAGE_MARGIN_BOTTOM_MM) * MM;

interface Props {
  content: TiptapDoc;
  editable: boolean;
  header: HeaderConfig;
  footer: FooterConfig;
  onChange: (doc: TiptapDoc) => void;
}

/**
 * Tiptap editor for the PDF-mapped scope: headings 1–3, bold/italic/underline, sub/superscript,
 * text color, highlight, font size/family, bullet/ordered lists, blockquote, horizontal rule,
 * table, text alignment and indentation. Strike/code/link/image are intentionally excluded
 * (image surfaces a "Coming soon" toast). Every styling option here is whitelisted by the
 * server sanitizer and rendered by the PDF generator so the export stays WYSIWYG.
 */
export function DocumentEditorTiptap({ content, editable, header, footer, onChange }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Out-of-scope v1 nodes/marks disabled so they cannot be produced by the editor.
        strike: false,
        code: false,
        codeBlock: false,
      }),
      Underline,
      TextStyle,
      Color,
      FontSize,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Indent,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: content as Content,
    editable,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as TiptapDoc),
  });

  useEffect(() => {
    if (editor) editor.setEditable(editable);
  }, [editor, editable]);

  // Sync external content (document switch / reload).
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const incoming = JSON.stringify(content);
    const current = JSON.stringify(editor.getJSON());
    if (incoming !== current) editor.commands.setContent(content as Content);
  }, [content, editor]);

  const onImageClick = () => showToast(t("editor.imageComingSoon"), false);

  return (
    <div
      className="flex flex-col flex-1 min-h-0"
      style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
    >
      {editable && editor && <DocumentToolbar editor={editor} onImageClick={onImageClick} />}
      {/* Scroll area uses the app surface; content flows over stacked white A4 pages (Word feel). */}
      <div className="tapiz-doc-scroll-shell flex-1 min-h-0 overflow-y-auto flex justify-center py-6 px-4"
        style={{ background: "var(--color-ink-200)" }}>
        <PagedSheet editor={editor} header={header} footer={footer} />
      </div>
    </div>
  );
}

/**
 * Renders the document as a vertical stack of discrete A4 pages — each with its own header/footer
 * band — and flows the single editor column over them. As the content grows past a page's printable
 * area, another page frame appears (smooth transition). One editor instance is kept for content
 * integrity; the page frames are a visual layer beneath the text, not real content splits.
 */
function PagedSheet({ editor, header, footer }: {
  editor: ReturnType<typeof useEditor>; header: HeaderConfig; footer: FooterConfig;
}) {
  const measureRef = useRef<HTMLDivElement | null>(null);
  const { pages } = usePageCount(measureRef, PAGE_CONTENT_PX);

  if (!editor) return null;

  return (
    <div className="tapiz-doc-pages">
      {/* Visual page frames (one A4 each) stacked behind the editor text. */}
      <div className="tapiz-doc-frames" aria-hidden>
        {Array.from({ length: pages }).map((_, i) => (
          <DocumentPageFrame key={i} pageNumber={i + 1} pageCount={pages} header={header} footer={footer} />
        ))}
      </div>
      {/* The single editor column, positioned over the frames' printable area. */}
      <div ref={measureRef} className="tapiz-doc-flow">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
