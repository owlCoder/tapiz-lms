import { useEditor, EditorContent, type Content } from "@tiptap/react";
import { useTranslation } from "react-i18next";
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
import { useEffect, useRef, useState } from "react";
import { Indent } from "./editor/indentExtension";
import "./editor/documentSheet.css";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import type { Editor } from "@tiptap/react";

// A4 geometry in CSS px (96 dpi: 1mm = 3.7795px). Content height = page height minus top+bottom margins.
const MM = 3.779528;
const PAGE_MARGIN_TOP_MM = 30;
const PAGE_MARGIN_BOTTOM_MM = 22;
const PAGE_CONTENT_PX = (297 - PAGE_MARGIN_TOP_MM - PAGE_MARGIN_BOTTOM_MM) * MM;

interface Props {
  content: TiptapDoc;
  editable: boolean;
  header: HeaderConfig;
  footer: FooterConfig;
  onChange: (doc: TiptapDoc) => void;
  onReady?: (editor: Editor | null) => void;
}

/**
 * Tiptap editor for the PDF-mapped scope: headings 1–3, bold/italic/underline, sub/superscript,
 * text color, highlight, font size/family, bullet/ordered lists, blockquote, horizontal rule,
 * table, text alignment and indentation. Strike/code/link/image are intentionally excluded
 * (image surfaces a "Coming soon" toast). Every styling option here is whitelisted by the
 * server sanitizer and rendered by the PDF generator so the export stays WYSIWYG.
 */
export function DocumentEditorTiptap({ content, editable, header, footer, onChange, onReady }: Props) {
  const { t } = useTranslation("documents");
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
  
  useEffect(() => {
    onReady?.(editor ?? null);
    return () => onReady?.(null);
  }, [editor, onReady]);

  return (
    <div
      className="flex flex-col flex-1 min-h-0"
      style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
    >
      <div
        className="tapiz-doc-scroll-shell flex-1 min-h-0 overflow-hidden px-4 py-5"
        style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--color-ink-200) 96%, transparent) 0%, color-mix(in srgb, var(--color-ink-100) 98%, transparent) 100%)" }}
      >
        <SinglePageSheet
          editor={editor}
          header={header}
          footer={footer}
          headerLabel={t("pdf.header")}
          pageOfLabel={t("editor.pageOf", { n: "__n__", total: "__total__" })}
          stampLabel={t("pdf.stamp")}
        />
      </div>
    </div>
  );
}

function SinglePageSheet({ editor, header, footer, headerLabel, pageOfLabel, stampLabel }: {
  editor: ReturnType<typeof useEditor>;
  header: HeaderConfig;
  footer: FooterConfig;
  headerLabel: string;
  pageOfLabel: string;
  stampLabel: string;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (!editor) return;
    const viewport = viewportRef.current;
    const contentEl = measureRef.current?.querySelector(".ProseMirror") as HTMLElement | null;
    if (!viewport || !contentEl) return;

    const updatePages = () => {
      const total = Math.max(1, Math.ceil(contentEl.scrollHeight / PAGE_CONTENT_PX) || 1);
      setPageCount(total);
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / PAGE_CONTENT_PX) + 1));
      setCurrentPage(nextPage);
    };

    updatePages();
    const onScroll = () => {
      const total = Math.max(1, Math.ceil(contentEl.scrollHeight / PAGE_CONTENT_PX) || 1);
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / PAGE_CONTENT_PX) + 1));
      setCurrentPage((prev) => (prev === nextPage ? prev : nextPage));
    };

    const ro = new ResizeObserver(updatePages);
    ro.observe(contentEl);
    viewport.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      ro.disconnect();
      viewport.removeEventListener("scroll", onScroll);
    };
  }, [editor]);

  if (!editor) return null;

  const headerLines = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .filter((line): line is string => !!line && line.trim().length > 0);

  return (
    <div className="tapiz-doc-sheet-shell">
      <div className="tapiz-doc-sheet">
        <div className="tapiz-doc-sheet-accent" />

        <header className="tapiz-doc-sheet-header">
          {headerLines.length > 0 ? (
            <div className="tapiz-doc-sheet-header-lines">
              {headerLines.map((line, index) => (
                <div key={`${line}-${index}`} className={index === 0 ? "tapiz-doc-sheet-header-title" : undefined}>
                  {line}
                </div>
              ))}
            </div>
          ) : (
            <div className="tapiz-doc-sheet-muted">{headerLabel}</div>
          )}
        </header>

        <div ref={viewportRef} className="tapiz-doc-sheet-body-scroll">
          <div ref={measureRef} className="tapiz-doc-flow">
            <EditorContent editor={editor} />
          </div>
        </div>

        <footer className="tapiz-doc-sheet-footer">
          <span className="tapiz-doc-sheet-footer-text">{footer.customText?.trim() || " "}</span>
          {footer.showPageNumber && (
            <span className="tapiz-doc-sheet-footer-num">
              {pageOfLabel.replace("__n__", String(currentPage)).replace("__total__", String(pageCount))}
            </span>
          )}
          <span className="tapiz-doc-sheet-stamp">{stampLabel}</span>
        </footer>
      </div>
    </div>
  );
}
