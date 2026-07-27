import { useEditor, EditorContent, type Content } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import StarterKit from "@tiptap/starter-kit";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { TextStyle, FontSize, FontFamily, Color } from "@tiptap/extension-text-style";
import { Highlight } from "@tiptap/extension-highlight";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TextAlign } from "@tiptap/extension-text-align";
import { CharacterCount } from "@tiptap/extension-character-count";
import { Placeholder } from "@tiptap/extension-placeholder";
import { useCallback, useEffect, useRef, useState } from "react";
import { Indent } from "./editor/indentExtension";
import { StorageImage, setImageUrlResolver, type ImageUrlResolver } from "./editor/imageExtension";
import {
  DocumentContextMenu,
  type DocumentContextMenuState,
} from "./editor/DocumentContextMenu";
import "./editor/documentSheet.css";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../models/DocumentConfig";
import type { Editor } from "@tiptap/react";

const MM = 3.779528;
const PAGE_MARGIN_TOP_MM = 30;
const PAGE_MARGIN_BOTTOM_MM = 22;

// Page dimensions in mm by size (width × height in portrait).
const PAGE_DIMS: Record<string, [number, number]> = {
  A4:     [210, 297],
  Letter: [215.9, 279.4],
};

function resolvePageCssVars(pageConfig: PageConfig): React.CSSProperties {
  const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS["A4"];
  const landscape = pageConfig.orientation === "landscape";
  const w = landscape ? ph : pw;
  const h = landscape ? pw : ph;
  const marginX = pageConfig.margin === "narrow" ? "12mm" : pageConfig.margin === "wide" ? "25mm" : "18mm";
  return {
    "--doc-page-w": `${w}mm`,
    "--doc-page-h": `${h}mm`,
    "--doc-margin-x": marginX,
  } as React.CSSProperties;
}

function pageContentPx(pageConfig: PageConfig): number {
  const [, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS["A4"];
  const landscape = pageConfig.orientation === "landscape";
  const h = landscape ? (PAGE_DIMS[pageConfig.size ?? "A4"]?.[0] ?? 210) : ph;
  return (h - PAGE_MARGIN_TOP_MM - PAGE_MARGIN_BOTTOM_MM) * MM;
}

const alignClass = (align: "left" | "center" | "right") =>
  align === "center" ? "tapiz-doc-footer-center" : align === "right" ? "tapiz-doc-footer-right" : "tapiz-doc-footer-left";

interface Props {
  content: TiptapDoc;
  editable: boolean;
  header: HeaderConfig;
  footer: FooterConfig;
  pageConfig?: PageConfig;
  onChange: (doc: TiptapDoc) => void;
  onReady?: (editor: Editor | null) => void;
  /** Resolves a storage file id to a signed URL for inline images. */
  resolveImageUrl?: ImageUrlResolver;
}

/**
 * Tiptap editor for the PDF-mapped scope: headings 1–3, bold/italic/underline, sub/superscript,
 * text color, highlight, font size/family, bullet/ordered lists, blockquote, horizontal rule,
 * table, text alignment, indentation, and inline images (JPEG/PNG/WebP, stored by file id — see
 * `imageExtension`). Strike/code/link are intentionally excluded. Every styling option here is
 * whitelisted by the server sanitizer and rendered by the PDF generator so the export stays WYSIWYG.
 */
export function DocumentEditorTiptap({ content, editable, header, footer, pageConfig = {}, onChange, onReady, resolveImageUrl }: Props) {
  const { t } = useTranslation("documents");
  const [zoom, setZoom] = useState(1);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Out-of-scope v1 nodes/marks disabled so they cannot be produced by the editor.
        strike: false,
        code: false,
        codeBlock: false,
      }),
      // Underline is not listed here: StarterKit 3.x already bundles it, and registering it again
      // triggers tiptap's "Duplicate extension names" warning.
      TextStyle,
      Color,
      FontSize,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Indent,
      StorageImage,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      CharacterCount,
      Placeholder.configure({ placeholder: t("editor.placeholder") }),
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

  /*
   * Image URLs resolve asynchronously, after `renderHTML` has already run without them. Publishing
   * the new resolver and re-dispatching an empty transaction repaints the resolved `src` without
   * modifying the document, so it never marks the doc dirty, never enters the undo stack, and never
   * triggers a spurious autosave.
   */
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    setImageUrlResolver(editor, resolveImageUrl);
    editor.view.dispatch(editor.view.state.tr.setMeta("addToHistory", false));
  }, [editor, resolveImageUrl]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-ink-300">
      <div
        className="tapiz-doc-scroll-shell min-h-0 flex-1 overflow-auto px-5 py-8"
        style={{ background: "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-primary-300) 5%, transparent), transparent 34%), linear-gradient(180deg, color-mix(in srgb, var(--color-ink-200) 94%, transparent) 0%, color-mix(in srgb, var(--color-ink-100) 98%, transparent) 100%)" }}
      >
        <SinglePageSheet
          editor={editor}
          header={header}
          footer={footer}
          pageConfig={pageConfig}
          zoom={zoom}
          headerLabel={t("pdf.header")}
          footerLabel={t("pdf.footer")}
          formatPage={(n, total) => {
            const fmt = footer.pageNumberFormat ?? "withTotal";
            if (fmt === "plain") return String(n);
            if (fmt === "withLabel") return t("editor.pageOf", { n, total });
            return t("editor.pageOfShort", { n, total });
          }}
        />
      </div>
      <ZoomControl zoom={zoom} onZoom={setZoom} />
    </div>
  );
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.1;

function ZoomControl({ zoom, onZoom }: { zoom: number; onZoom: (z: number) => void }) {
  const { t } = useTranslation("documents");
  const clamp = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
  return (
    <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-xl border border-border/65 bg-ink-300/95 px-1.5 py-1 shadow-lg backdrop-blur-md">
      <button
        type="button"
        title={t("editor.zoomOut")}
        onClick={() => onZoom(clamp(zoom - ZOOM_STEP))}
        disabled={zoom <= ZOOM_MIN}
        className="flex h-7 w-7 items-center justify-center rounded-lg text-base leading-none text-txt-2 transition-colors hover:bg-ink-200 disabled:opacity-40"
      >
        −
      </button>
      <button
        type="button"
        title={t("editor.zoomReset")}
        onClick={() => onZoom(1)}
        className="min-w-11 rounded-lg px-1 py-1 text-center text-xs font-medium tabular-nums text-txt-2 hover:bg-ink-200"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        title={t("editor.zoomIn")}
        onClick={() => onZoom(clamp(zoom + ZOOM_STEP))}
        disabled={zoom >= ZOOM_MAX}
        className="flex h-7 w-7 items-center justify-center rounded-lg text-base leading-none text-txt-2 transition-colors hover:bg-ink-200 disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}

function SinglePageSheet({ editor, header, footer, pageConfig, zoom, headerLabel, footerLabel, formatPage }: {
  editor: ReturnType<typeof useEditor>;
  header: HeaderConfig;
  footer: FooterConfig;
  pageConfig: PageConfig;
  zoom: number;
  headerLabel: string;
  footerLabel: string;
  formatPage: (currentPage: number, pageCount: number) => string;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [contextMenu, setContextMenu] = useState<DocumentContextMenuState | null>(null);
  const contentPx = pageContentPx(pageConfig);

  const openContextMenu = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!editor) return;
    event.preventDefault();
    event.stopPropagation();

    const hit = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (hit) {
      const { from, to } = editor.state.selection;
      if (hit.pos < from || hit.pos > to) {
        editor.chain().focus().setTextSelection(hit.pos).run();
      }
    }
    setContextMenu({ x: event.clientX, y: event.clientY });
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const viewport = viewportRef.current;
    const contentEl = measureRef.current?.querySelector(".ProseMirror") as HTMLElement | null;
    if (!viewport || !contentEl) return;

    const updatePages = () => {
      const total = Math.max(1, Math.ceil(contentEl.scrollHeight / contentPx) || 1);
      setPageCount(total);
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / contentPx) + 1));
      setCurrentPage(nextPage);
    };

    updatePages();
    const onScroll = () => {
      const total = Math.max(1, Math.ceil(contentEl.scrollHeight / contentPx) || 1);
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / contentPx) + 1));
      setCurrentPage((prev) => (prev === nextPage ? prev : nextPage));
    };

    const ro = new ResizeObserver(updatePages);
    ro.observe(contentEl);
    viewport.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      ro.disconnect();
      viewport.removeEventListener("scroll", onScroll);
    };
  }, [editor, contentPx]);

  if (!editor) return null;

  const headerLines = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .filter((line): line is string => !!line && line.trim().length > 0);
  const hasFooterContent = !!footer.customText?.trim() || !!footer.showPageNumber;

  return (
    <div className="tapiz-doc-sheet-shell" style={{ "--doc-zoom": zoom, ...resolvePageCssVars(pageConfig) } as React.CSSProperties}>
      <div className="tapiz-doc-sheet">
        {/* Header, content and footer all live inside the single scroll viewport, so the header
            scrolls away with the text instead of staying pinned. The PDF export renders the real
            per-page header/footer server-side. Plain <div>s (not <header>/<footer>) so the global
            `header { background: ink }` theme rule cannot tint these white paper bands. */}
        <div ref={viewportRef} className="tapiz-doc-sheet-body-scroll">
          <div className="tapiz-doc-sheet-header">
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
          </div>

          <div
            ref={measureRef}
            className="tapiz-doc-flow"
            onContextMenu={openContextMenu}
          >
            <EditorContent editor={editor} />
          </div>

          <div className="tapiz-doc-sheet-footer">
            {hasFooterContent ? (
              <>
                {footer.customText?.trim() && (
                  <span className={`tapiz-doc-sheet-footer-item ${alignClass(footer.customTextAlign ?? "left")}`}>
                    {footer.customText.trim()}
                  </span>
                )}
                {footer.showPageNumber && (
                  <span className={`tapiz-doc-sheet-footer-item ${alignClass(footer.pageNumberAlign ?? "right")}`}>
                    {formatPage(currentPage, pageCount)}
                  </span>
                )}
              </>
            ) : (
              /* Mirrors the header's empty state so both bands stay visible and discoverable
                 instead of the footer silently collapsing when nothing is configured. */
              <div className="tapiz-doc-sheet-muted">{footerLabel}</div>
            )}
          </div>
        </div>
      </div>

      {contextMenu ? (
        <DocumentContextMenu
          editor={editor}
          state={contextMenu}
          editable={editor.isEditable}
          onClose={() => setContextMenu(null)}
        />
      ) : null}
    </div>
  );
}
