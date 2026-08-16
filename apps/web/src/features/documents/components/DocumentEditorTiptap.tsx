import { useEditor, EditorContent, type Content } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import StarterKit from "@tiptap/starter-kit";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { TextStyle, FontSize, FontFamily, Color } from "@tiptap/extension-text-style";
import { Highlight } from "@tiptap/extension-highlight";
import { Link } from "@tiptap/extension-link";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TextAlign } from "@tiptap/extension-text-align";
import { CharacterCount } from "@tiptap/extension-character-count";
import { Placeholder } from "@tiptap/extension-placeholder";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Indent } from "./editor/indentExtension";
import { PageBreak } from "./editor/pageBreakExtension";
import { FindReplace } from "./editor/findReplaceExtension";
import { StorageImage, setImageUrlResolver, type ImageUrlResolver } from "./editor/imageExtension";
import { resolveFloatingImagePosition } from "./editor/floatingImageLayout";
import { useFloatingImageDrag } from "./editor/useFloatingImageDrag";
import {
  DocumentContextMenu,
  type DocumentContextMenuState,
} from "./editor/DocumentContextMenu";
import "./editor/documentSheet.css";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../models/DocumentConfig";
import type { Editor } from "@tiptap/react";

const MM = 3.779528;
const HEADER_BAND_MM = 32;
const FOOTER_BAND_MM = 24;
const VERTICAL_MARGIN_MM: Record<NonNullable<PageConfig["margin"]>, [number, number]> = {
  narrow: [10, 8],
  normal: [14, 12],
  wide: [20, 18],
};
/** Visual-only space between physical paper sheets. It collapses to zero while PDF capture runs. */
const PAGE_GAP_PX = 32;

const PAGE_DIMS: Record<string, [number, number]> = {
  A4: [210, 297],
  Letter: [215.9, 279.4],
};

function resolvePageCssVars(pageConfig: PageConfig): React.CSSProperties {
  const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS.A4;
  const landscape = pageConfig.orientation === "landscape";
  const w = landscape ? ph : pw;
  const h = landscape ? pw : ph;
  const marginX = pageConfig.margin === "narrow" ? "12mm" : pageConfig.margin === "wide" ? "25mm" : "18mm";
  const [marginTop, marginBottom] = VERTICAL_MARGIN_MM[pageConfig.margin ?? "normal"];
  return {
    "--doc-page-w": `${w}mm`,
    "--doc-page-h": `${h}mm`,
    "--doc-margin-x": marginX,
    "--doc-margin-top": `${marginTop}mm`,
    "--doc-margin-bottom": `${marginBottom}mm`,
  } as React.CSSProperties;
}

/** Full physical sheet height, not merely the text/content area. */
function physicalPageHeightPx(pageConfig: PageConfig): number {
  const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS.A4;
  const h = pageConfig.orientation === "landscape" ? pw : ph;
  return h * MM;
}

/**
 * Height available to text on one physical sheet. Header/footer reservations are repeated in the
 * pagination geometry even though their current visual renderer is shared by the continuous editor
 * surface. This prevents text from ever entering page chrome or the top/bottom margins.
 */
function pageContentPx(pageConfig: PageConfig, hasHeader: boolean, hasFooter: boolean): number {
  const pageHeight = physicalPageHeightPx(pageConfig) / MM;
  const [marginTop, marginBottom] = VERTICAL_MARGIN_MM[pageConfig.margin ?? "normal"];
  const chrome = marginTop + marginBottom + (hasHeader ? HEADER_BAND_MM : 0) + (hasFooter ? FOOTER_BAND_MM : 0);
  return (pageHeight - chrome) * MM;
}

/** Usable content-box width in px, for clamping a floating image's horizontal drag range. */
function pageContentWidthPx(pageConfig: PageConfig): number {
  const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS.A4;
  const w = pageConfig.orientation === "landscape" ? ph : pw;
  const marginMm = pageConfig.margin === "narrow" ? 12 : pageConfig.margin === "wide" ? 25 : 18;
  return (w - marginMm * 2) * MM;
}

interface FloatingImageNode {
  pos: number;
  fileId: string | null;
  alt: string | null;
  widthPct: number | null;
  flowY: number;
  x: number;
}

function collectFloatingImages(doc: Editor["state"]["doc"]): FloatingImageNode[] {
  const found: FloatingImageNode[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.floating) {
      found.push({
        pos,
        fileId: (node.attrs.fileId as string | null) ?? null,
        alt: (node.attrs.alt as string | null) ?? null,
        widthPct: Number(node.attrs.width) || null,
        flowY: Number(node.attrs.flowY) || 0,
        x: Number(node.attrs.x) || 0,
      });
    }
  });
  return found;
}

const alignClass = (align: "left" | "center" | "right") =>
  align === "center" ? "tapiz-doc-footer-center" : align === "right" ? "tapiz-doc-footer-right" : "tapiz-doc-footer-left";

/** Everything `exportDocumentPdf` needs, kept current by `SinglePageSheet` as layout changes. */
export interface DocumentExportHandle {
  sheetEl: HTMLElement;
  /** Start of each page after the first, relative to the ProseMirror content origin, gap-free. */
  pageGuideTops: number[];
  pageWidthMm: number;
  pageHeightMm: number;
}

interface Props {
  content: TiptapDoc;
  editable: boolean;
  header: HeaderConfig;
  footer: FooterConfig;
  pageConfig?: PageConfig;
  onChange: (doc: TiptapDoc) => void;
  onReady?: (editor: Editor | null) => void;
  resolveImageUrl?: ImageUrlResolver;
  imagesLoading?: boolean;
  onExportHandleChange?: (handle: DocumentExportHandle | null) => void;
}

export function DocumentEditorTiptap({ content, editable, header, footer, pageConfig = {}, onChange, onReady, resolveImageUrl, imagesLoading = false, onExportHandleChange }: Props) {
  const { t } = useTranslation("documents");
  const [zoom, setZoom] = useState(1);
  const [fitZoom, setFitZoom] = useState(1);
  const scrollShellRef = useRef<HTMLDivElement>(null);
  const zoomChangedByUserRef = useRef(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ strike: false, code: false, codeBlock: false }),
      TextStyle,
      Color,
      FontSize,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        protocols: ["http", "https", "mailto"],
        HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Indent,
      PageBreak,
      FindReplace,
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

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    setImageUrlResolver(editor, resolveImageUrl);
    editor.view.dispatch(editor.view.state.tr.setMeta("addToHistory", false));
  }, [editor, resolveImageUrl]);

  useEffect(() => {
    const shell = scrollShellRef.current;
    if (!shell) return;
    const pageWidthCssPixels = 210 * 96 / 25.4;
    const measure = () => {
      const availableWidth = Math.max(0, shell.clientWidth - 20);
      const nextFit = shell.clientWidth <= 767
        ? Math.min(1, Math.max(ZOOM_MIN, availableWidth / pageWidthCssPixels))
        : 1;
      setFitZoom(nextFit);
      if (!zoomChangedByUserRef.current) setZoom(nextFit);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shell);
    return () => observer.disconnect();
  }, []);

  const onZoom = useCallback((nextZoom: number) => {
    zoomChangedByUserRef.current = Math.abs(nextZoom - fitZoom) > 0.01;
    setZoom(nextZoom);
  }, [fitZoom]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-ink-300">
      {imagesLoading ? (
        <div
          className="tapiz-doc-image-loading pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-primary-300/30 bg-ink-100/95 px-3 py-1.5 text-xs font-medium text-txt-2 shadow-lg backdrop-blur"
          role="status"
          aria-live="polite"
        >
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-300/30 border-t-primary-300" aria-hidden="true" />
          <span>{t("loading")}</span>
        </div>
      ) : null}
      <div
        ref={scrollShellRef}
        className="tapiz-doc-scroll-shell min-h-0 flex-1 overflow-auto px-5 pb-6 pt-3"
        style={{ background: "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-primary-300) 5%, transparent), transparent 34%), linear-gradient(180deg, color-mix(in srgb, var(--color-ink-200) 94%, transparent) 0%, color-mix(in srgb, var(--color-ink-100) 98%, transparent) 100%)" }}
      >
        <SinglePageSheet
          editor={editor}
          header={header}
          footer={footer}
          pageConfig={pageConfig}
          zoom={zoom}
          resolveImageUrl={resolveImageUrl}
          onExportHandleChange={onExportHandleChange}
          scrollShellRef={scrollShellRef}
          formatPage={(n, total) => {
            const fmt = footer.pageNumberFormat ?? "withTotal";
            if (fmt === "plain") return String(n);
            if (fmt === "withLabel") return t("editor.pageOf", { n, total });
            return t("editor.pageOfShort", { n, total });
          }}
        />
      </div>
      <ZoomControl zoom={zoom} resetZoom={fitZoom} onZoom={onZoom} />
    </div>
  );
}

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.1;

function ZoomControl({ zoom, resetZoom, onZoom }: { zoom: number; resetZoom: number; onZoom: (z: number) => void }) {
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
        onClick={() => onZoom(resetZoom)}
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

function SinglePageSheet({ editor, header, footer, pageConfig, zoom, resolveImageUrl, formatPage, onExportHandleChange, scrollShellRef }: {
  editor: ReturnType<typeof useEditor>;
  header: HeaderConfig;
  footer: FooterConfig;
  pageConfig: PageConfig;
  zoom: number;
  resolveImageUrl?: ImageUrlResolver;
  formatPage: (currentPage: number, pageCount: number) => string;
  onExportHandleChange?: (handle: DocumentExportHandle | null) => void;
  scrollShellRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation("documents");
  const sheetShellRef = useRef<HTMLDivElement>(null);
  const sheetElRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageGuideTops, setPageGuideTops] = useState<number[]>([]);
  const [contextMenu, setContextMenu] = useState<DocumentContextMenuState | null>(null);
  const [selectedFloatingPos, setSelectedFloatingPos] = useState<number | null>(null);
  const headerLines = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .filter((line): line is string => !!line && line.trim().length > 0);
  const hasFooterContent = !!footer.customText?.trim() || !!footer.showPageNumber;
  const pageHeightPx = physicalPageHeightPx(pageConfig);
  const contentPx = pageContentPx(pageConfig, headerLines.length > 0, hasFooterContent);
  const contentWidthPx = pageContentWidthPx(pageConfig);
  const zoomRef = useRef(zoom);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);

  const [editorVersion, setEditorVersion] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const bump = () => setEditorVersion((v) => v + 1);
    editor.on("transaction", bump);
    return () => { editor.off("transaction", bump); };
  }, [editor]);

  const floatingImages = useMemo(
    () => (editor ? collectFloatingImages(editor.state.doc) : []),
    [editor, editorVersion], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const { dragState, onPointerDown, onPointerMove, onPointerUp } = useFloatingImageDrag({
    editor: editor as Editor,
    pageGuideTops,
    contentPx,
    pageContentWidthPx: contentWidthPx,
  });

  const openContextMenu = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!editor) return;
    event.preventDefault();
    event.stopPropagation();

    const hit = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (hit) {
      const { from, to } = editor.state.selection;
      if (hit.pos < from || hit.pos > to) editor.chain().focus().setTextSelection(hit.pos).run();
    }
    setContextMenu({ x: event.clientX, y: event.clientY });
  }, [editor]);

  /*
   * The crucial invariant is that pageGuideTops marks PHYSICAL page starts, not text-area ends.
   * The old code advanced by `contentPx`, so a paragraph moved to the next page started exactly at
   * that next sheet's top edge. The bottom margin of page N and top margin of page N+1 simply ceased
   * to exist; the PDF reused those same wrong cuts and reproduced the clipping.
   *
   * ProseMirror's origin is already at page 1's content top (after the first header/top margin), so
   * the content window for physical page N is:
   *   [N * pageHeightPx, N * pageHeightPx + contentPx]
   * and the next page's content starts at (N + 1) * pageHeightPx. Moving a crossing block to that
   * start therefore inserts the complete bottom chrome + next top chrome in one deterministic gap.
   */
  useEffect(() => {
    if (!editor) return;
    const viewport = scrollShellRef.current;
    const contentEl = measureRef.current?.querySelector(".ProseMirror") as HTMLElement | null;
    if (!viewport || !contentEl) return;

    const pageCountRef = { current: 1 };

    const applyPageBreaks = () => {
      const blocks = Array.from(contentEl.children) as HTMLElement[];
      for (const block of blocks) block.style.marginTop = "";

      let forceBreakBeforeNext = false;
      let maxPageIndex = 0;

      const pushTo = (block: HTMLElement, targetTop: number) => {
        const top = block.offsetTop;
        const delta = targetTop - top;
        if (delta <= 0) return;
        const existing = parseFloat(block.style.marginTop || "0") || 0;
        block.style.marginTop = `${existing + delta}px`;
      };

      for (const block of blocks) {
        if (forceBreakBeforeNext) {
          const pageIndex = Math.max(0, Math.floor(block.offsetTop / pageHeightPx));
          pushTo(block, (pageIndex + 1) * pageHeightPx);
          forceBreakBeforeNext = false;
        }

        let top = block.offsetTop;
        const height = block.offsetHeight;
        let pageIndex = Math.max(0, Math.floor(top / pageHeightPx));
        let pageStart = pageIndex * pageHeightPx;
        let contentEnd = pageStart + contentPx;
        let nextPageStart = pageStart + pageHeightPx;
        let bottom = top + height;

        // Normal blocks may never occupy a page's bottom chrome or straddle its content boundary.
        // A block taller than the entire content region remains splittable only by the browser itself;
        // pushing it forever would be impossible, so leave that existing edge case untouched.
        const startsInBottomChrome = top >= contentEnd && top < nextPageStart;
        const crossesContentEnd = top < contentEnd && bottom > contentEnd && height <= contentPx;
        if (startsInBottomChrome || crossesContentEnd) {
          pushTo(block, nextPageStart);
          top = block.offsetTop;
          pageIndex = Math.max(0, Math.floor(top / pageHeightPx));
          pageStart = pageIndex * pageHeightPx;
          contentEnd = pageStart + contentPx;
          nextPageStart = pageStart + pageHeightPx;
          bottom = top + height;
        }

        maxPageIndex = Math.max(
          maxPageIndex,
          Math.max(0, Math.floor(Math.max(top, bottom - 1) / pageHeightPx)),
        );

        if (block.hasAttribute("data-page-break")) forceBreakBeforeNext = true;
      }

      // On screen only, add the visual inter-sheet gap to every block that starts a new physical
      // page because of pagination. PDF export collapses this custom property to zero, leaving the
      // physical page geometry and margins intact.
      for (const block of blocks) {
        const marginTop = parseFloat(block.style.marginTop || "0");
        if (marginTop > 0) block.style.marginTop = `calc(${marginTop}px + var(--tapiz-doc-page-gap, 0px))`;
      }

      const total = Math.max(1, maxPageIndex + 1);
      const boundaries = Array.from({ length: total - 1 }, (_, index) => (index + 1) * pageHeightPx);
      setPageGuideTops(boundaries);
      pageCountRef.current = total;
      setPageCount(total);

      const stride = (pageHeightPx + PAGE_GAP_PX) * zoomRef.current;
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / stride) + 1));
      setCurrentPage(nextPage);
    };

    applyPageBreaks();
    const onScroll = () => {
      setCurrentPage((prev) => {
        const total = pageCountRef.current;
        const stride = (pageHeightPx + PAGE_GAP_PX) * zoomRef.current;
        const next = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / stride) + 1));
        return prev === next ? prev : next;
      });
    };

    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(applyPageBreaks);
    });
    ro.observe(contentEl);
    viewport.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      viewport.removeEventListener("scroll", onScroll);
    };
  }, [editor, contentPx, pageHeightPx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sheetEl = sheetElRef.current;
    if (!sheetEl || !onExportHandleChange) return;
    const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS.A4;
    const landscape = pageConfig.orientation === "landscape";
    onExportHandleChange({
      sheetEl,
      pageGuideTops,
      pageWidthMm: landscape ? ph : pw,
      pageHeightMm: landscape ? pw : ph,
    });
    return () => onExportHandleChange(null);
  }, [pageGuideTops, pageConfig.size, pageConfig.orientation, onExportHandleChange]);

  if (!editor) return null;

  // Page backgrounds now represent full physical sheets. Previously their height ended at the text
  // boundary, which visually turned the bottom margin into dark inter-page canvas and made the next
  // page appear to begin before the previous A4/Letter sheet had actually ended.
  const pageBoxes = Array.from({ length: pageCount }, (_, index) => ({
    top: index * (pageHeightPx + PAGE_GAP_PX),
    height: pageHeightPx,
  }));
  const sheetMinHeight = pageCount * pageHeightPx + Math.max(0, pageCount - 1) * PAGE_GAP_PX;

  return (
    <div
      ref={sheetShellRef}
      className="tapiz-doc-sheet-shell"
      style={{
        "--doc-zoom": zoom,
        "--doc-page-break-label": JSON.stringify(t("layout.pageBreak")),
        ...resolvePageCssVars(pageConfig),
      } as React.CSSProperties}
    >
      <div ref={sheetElRef} className="tapiz-doc-sheet" style={{ minHeight: `${sheetMinHeight}px` }}>
        <div className="tapiz-doc-page-backgrounds" aria-hidden="true">
          {pageBoxes.map((box, index) => (
            <div
              key={index}
              className="tapiz-doc-page-bg"
              style={{ top: `${box.top}px`, height: `${box.height}px` }}
            />
          ))}
        </div>

        <div className="tapiz-doc-sheet-body-scroll">
          {headerLines.length > 0 ? (
            <div className="tapiz-doc-sheet-header">
              <div className="tapiz-doc-sheet-header-lines">
                {headerLines.map((line, index) => (
                  <div key={`${line}-${index}`} className={index === 0 ? "tapiz-doc-sheet-header-title" : undefined}>
                    {line}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div ref={measureRef} className="tapiz-doc-flow" onContextMenu={openContextMenu}>
            {floatingImages.length > 0 ? (
              <div className="tapiz-doc-floating-images-layer" aria-hidden={!editor.isEditable}>
                {floatingImages.map((img) => {
                  const isDragging = dragState?.pos === img.pos;
                  const flowY = isDragging ? undefined : img.flowY;
                  const { page, topWithinPage } = isDragging
                    ? { page: dragState.page, topWithinPage: dragState.topWithinPage }
                    : resolveFloatingImagePosition(flowY ?? img.flowY, pageGuideTops, contentPx);
                  const x = isDragging ? dragState.x : img.x;
                  const pageStartPx = page === 1 ? 0 : pageGuideTops[page - 2];
                  const url = img.fileId ? resolveImageUrl?.(img.fileId) : undefined;
                  return (
                    <img
                      key={img.pos}
                      src={url ?? ""}
                      alt={img.alt ?? ""}
                      className={`tapiz-doc-floating-image${isDragging ? " dragging" : ""}${selectedFloatingPos === img.pos ? " selected" : ""}`}
                      style={{
                        top: `calc(var(--doc-margin-top) + ${pageStartPx + topWithinPage}px)`,
                        left: `${x}px`,
                        width: img.widthPct ? `${img.widthPct}%` : undefined,
                      }}
                      draggable={false}
                      onClick={() => setSelectedFloatingPos(img.pos)}
                      onPointerDown={(event) => {
                        if (!editor.isEditable) return;
                        setSelectedFloatingPos(img.pos);
                        const rect = event.currentTarget.getBoundingClientRect();
                        onPointerDown(event, img.pos, img.flowY, img.x, rect.width, rect.height);
                      }}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                    />
                  );
                })}
              </div>
            ) : null}
            <EditorContent editor={editor} />
          </div>

          {hasFooterContent ? (
            <div className="tapiz-doc-sheet-footer">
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
            </div>
          ) : null}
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
