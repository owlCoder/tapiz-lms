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
/** Header/footer band heights, mirroring `--doc-header-h`/`--doc-footer-h` in documentSheet.css.
 *  Only counted against a page's usable content height when a header/footer actually renders
 *  (`headerLines.length > 0` / `hasFooterContent`) — an unconfigured band draws nothing on screen,
 *  so charging its height against every page's budget regardless left far too little room for a
 *  document with no header/footer and pushed blocks to the next page prematurely, which is what
 *  produced the large blank gaps mid-page. */
const HEADER_BAND_MM = 32;
const FOOTER_BAND_MM = 24;
/** Flow padding-top/bottom by `pageConfig.margin`, mirroring `--doc-margin-top`/`--doc-margin-bottom`
 *  in documentSheet.css (and `--doc-margin-x` in `resolvePageCssVars` below) — the vertical half of
 *  the same narrow/normal/wide choice. Previously hardcoded to 14mm/12mm regardless of this setting,
 *  so picking "wide" only widened the side margins and left pagination math unchanged. */
const VERTICAL_MARGIN_MM: Record<NonNullable<PageConfig["margin"]>, [number, number]> = {
  narrow: [10, 8],
  normal: [14, 12],
  wide:   [20, 18],
};
/** On-screen-only visual gap between the stacked `.tapiz-doc-page-bg` boxes, so consecutive pages
 *  read as separate sheets with real space (and the outer canvas background) between them, Word/Docs
 *  style — not a band drawn across touching text. Never applied to PDF export slicing or floating-
 *  image placement — see `applyPageBreaks`'s comment on keeping `pageGuideTops` at the true, gap-free
 *  boundary. Mirrored in CSS as `--tapiz-doc-page-gap` (documentSheet.css), which is what actually
 *  drives the flow's extra `margin-top` push so `.tapiz-doc-exporting` can collapse it without a JS
 *  re-run; this JS constant only positions the decorative page-background boxes to match. */
const PAGE_GAP_PX = 32;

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
  const [marginTop, marginBottom] = VERTICAL_MARGIN_MM[pageConfig.margin ?? "normal"];
  return {
    "--doc-page-w": `${w}mm`,
    "--doc-page-h": `${h}mm`,
    "--doc-margin-x": marginX,
    "--doc-margin-top": `${marginTop}mm`,
    "--doc-margin-bottom": `${marginBottom}mm`,
  } as React.CSSProperties;
}

/**
 * Usable content height (px) for one page, matching what actually renders: the flow's own
 * padding-top/bottom (by `pageConfig.margin`) plus the header/footer band heights, but only for
 * whichever bands are actually configured — an empty header/footer renders no band at all, so it
 * must not be charged against the budget either. This is what `applyPageBreaks` measures blocks
 * against, so it has to match the DOM pixel-for-pixel or content gets pushed to the next page too
 * early (or too late), which is what produced the oversized blank gaps mid-document.
 */
function pageContentPx(pageConfig: PageConfig, hasHeader: boolean, hasFooter: boolean): number {
  const [, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS["A4"];
  const landscape = pageConfig.orientation === "landscape";
  const h = landscape ? (PAGE_DIMS[pageConfig.size ?? "A4"]?.[0] ?? 210) : ph;
  const [marginTop, marginBottom] = VERTICAL_MARGIN_MM[pageConfig.margin ?? "normal"];
  const chrome = marginTop + marginBottom + (hasHeader ? HEADER_BAND_MM : 0) + (hasFooter ? FOOTER_BAND_MM : 0);
  return (h - chrome) * MM;
}

/** Usable content-box width in px, for clamping a floating image's horizontal drag range. */
function pageContentWidthPx(pageConfig: PageConfig): number {
  const [pw] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS["A4"];
  const landscape = pageConfig.orientation === "landscape";
  const [, defaultH] = PAGE_DIMS["A4"];
  const w = landscape ? (PAGE_DIMS[pageConfig.size ?? "A4"]?.[1] ?? defaultH) : pw;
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

/** Walks the doc for `image` nodes with `floating: true`, at any nesting depth. */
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
  /** Resolves a storage file id to a signed URL for inline images. */
  resolveImageUrl?: ImageUrlResolver;
  /** Non-blocking status while imported image URLs are being signed by the API. */
  imagesLoading?: boolean;
  /**
   * Called whenever the data `exportDocumentPdf` needs changes (sheet mounts, page count/size
   * changes). `DocumentEditor.tsx` stores the latest handle in a ref and reads it on export click,
   * rather than this component owning the export trigger itself — export is a toolbar action that
   * lives in the parent, not something the sheet initiates on its own.
   */
  onExportHandleChange?: (handle: DocumentExportHandle | null) => void;
}

/**
 * Tiptap editor for the PDF-mapped scope: headings 1–3, bold/italic/underline, sub/superscript,
 * text color, highlight, font size/family, bullet/ordered lists, blockquote, horizontal rule,
 * table, text alignment, indentation, links (http/https/mailto only), hard page breaks, and inline
 * images (JPEG/PNG/WebP, stored by file id — see `imageExtension`). Strike/code are intentionally
 * excluded. Every styling option here is whitelisted by the server sanitizer and rendered by the PDF
 * generator so the export stays WYSIWYG.
 */
export function DocumentEditorTiptap({ content, editable, header, footer, pageConfig = {}, onChange, onReady, resolveImageUrl, imagesLoading = false, onExportHandleChange }: Props) {
  const { t } = useTranslation("documents");
  const [zoom, setZoom] = useState(1);
  const [fitZoom, setFitZoom] = useState(1);
  const scrollShellRef = useRef<HTMLDivElement>(null);
  const zoomChangedByUserRef = useRef(false);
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
      /*
       * `autolink` turns a typed URL into a link as you go; `linkOnPaste` does the same for a
       * pasted one. `openOnClick` stays off so clicking inside the editor places the caret rather
       * than navigating away mid-edit — the ribbon's "open link" action is how you follow one.
       *
       * `protocols` mirrors the server's `ALLOWED_LINK_SCHEMES` whitelist, so the editor cannot
       * produce an href the sanitizer would silently strip on save. The server remains the real
       * boundary; this only keeps the two from disagreeing in front of the user.
       */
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

  /*
   * A4 is wider than a phone even before the editor chrome is counted. On narrow screens the
   * initial zoom follows the available viewport so the whole page is readable immediately, while
   * an explicit user zoom remains authoritative across later resizes.
   */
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
        /* Tight top padding: the sheet sits directly under the ribbon, and the generous py-8 here
           was pure dead space that pushed the paper's bottom edge out of view. */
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
  /** The outer `.tapiz-doc-scroll-shell` (owned by `DocumentEditorTiptap`) now does all scrolling —
   *  pages stack and flow continuously inside it, Word/Docs-style, instead of each page being clipped
   *  to one page-height box with its own inner scroll. Current-page tracking below reads this
   *  element's `scrollTop` instead of an inner viewport that no longer scrolls. */
  scrollShellRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation("documents");
  const sheetShellRef = useRef<HTMLDivElement>(null);
  const sheetElRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageGuideTops, setPageGuideTops] = useState<number[]>([]);
  /** Parallel to `pageGuideTops` — see `applyPageBreaks`'s `boundaryIsRealBreak` comment. Drives
   *  which page-background boxes merge across an oversized (unbreakable) block instead of drawing a
   *  seam mid-block. Never fed to PDF export slicing or floating-image placement — those still use
   *  every boundary in `pageGuideTops` unfiltered. */
  const [pageBoundaryIsReal, setPageBoundaryIsReal] = useState<boolean[]>([]);
  /** Top offset (px) of `.tapiz-doc-flow .ProseMirror` within `.tapiz-doc-sheet` — the same origin
   *  `pageGuideTops` values (measured via `block.offsetTop` against `.ProseMirror`) are relative to.
   *  Kept here so the on-screen page-background boxes can be positioned relative to `.tapiz-doc-sheet`
   *  and still land exactly on the real content boundaries, including the header band on page 1. */
  const [flowOffsetTop, setFlowOffsetTop] = useState(0);
  const [contextMenu, setContextMenu] = useState<DocumentContextMenuState | null>(null);
  const [selectedFloatingPos, setSelectedFloatingPos] = useState<number | null>(null);
  const headerLines = [header.universityName, header.facultyName, header.subjectName, header.academicYear]
    .filter((line): line is string => !!line && line.trim().length > 0);
  const hasFooterContent = !!footer.customText?.trim() || !!footer.showPageNumber;
  const contentPx = pageContentPx(pageConfig, headerLines.length > 0, hasFooterContent);
  const contentWidthPx = pageContentWidthPx(pageConfig);
  // Read from the scroll/resize handlers below without forcing them to re-attach on every zoom tick.
  const zoomRef = useRef(zoom);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);

  // `editor` itself stays referentially stable across transactions (Tiptap mutates it in place),
  // so a version counter bumped from `onTransaction` is what actually makes the memo below react
  // to doc changes — reading `editor.state.doc` in the body without a matching identity-changing
  // dependency would silently go stale.
  const [editorVersion, setEditorVersion] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const bump = () => setEditorVersion((v) => v + 1);
    editor.on("transaction", bump);
    return () => { editor.off("transaction", bump); };
  }, [editor]);

  // Recomputed on every doc change so a newly-detached image (or a moved one, before its drag
  // commits) shows up immediately — cheap: a single tree walk over a document-sized node count.
  // `editorVersion` isn't read in the body; it exists only to invalidate this memo, since `editor`
  // itself doesn't change identity across transactions (see the effect above).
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
      if (hit.pos < from || hit.pos > to) {
        editor.chain().focus().setTextSelection(hit.pos).run();
      }
    }
    setContextMenu({ x: event.clientX, y: event.clientY });
  }, [editor]);

  /*
   * Pagination is simulated, not real CSS fragmentation: ProseMirror keeps one continuous flow, and
   * the page-background boxes (`pageBoxes`, rendered further below) are drawn at each `contentPx`
   * multiple to show where the PDF export will cut. Without the correction below, a block could
   * straddle that boundary — invisible to a background layer sitting behind the text, since it does
   * not push content out of its way, so it would visibly cut through a paragraph or heading.
   * `applyPageBreaks` fixes that by measuring every top-level block, and where one would straddle a
   * page boundary, pushing it down with `margin-top` so it starts clean on the next page — then
   * recording the resulting (post-push) boundary Y so the background boxes line up with the real gap
   * this creates instead of the original unadjusted math.
   */
  useEffect(() => {
    if (!editor) return;
    const viewport = scrollShellRef.current;
    const contentEl = measureRef.current?.querySelector(".ProseMirror") as HTMLElement | null;
    if (!viewport || !contentEl) return;

    const pageCountRef = { current: 1 };

    const applyPageBreaks = () => {
      // Clear previous corrections before re-measuring, or accumulated margin-top would compound
      // on every call (ResizeObserver fires again once these very style writes reflow the page).
      const blocks = Array.from(contentEl.children) as HTMLElement[];
      for (const block of blocks) block.style.marginTop = "";

      const boundaries: number[] = [];
      // Parallel to `boundaries`: false for a boundary that lands mid-block (an unbreakable block —
      // image, table, long paragraph — taller than one page's content height; "no amount of pushing
      // can fix" that, per the branch below). The on-screen page-background boxes must NOT draw a
      // seam/gap at one of these — doing so is exactly what made an oversized block visibly bleed
      // across a page-box edge into the next page's white box. `pageGuideTops` (fed to PDF export
      // slicing and floating-image placement) still gets every boundary unfiltered — a PDF page cut
      // through tall content is an existing, separately-accepted limitation, invisible in the same
      // jarring way an on-screen box edge is, so only the visual page-box layer needs to skip these.
      const boundaryIsRealBreak: boolean[] = [];
      let nextBoundary = contentPx;
      let forceBreakBeforeNext = false;

      for (const block of blocks) {
        // A hard page-break node (Layout ribbon "Page break") always starts a fresh page in the PDF
        // export, regardless of how much room is left — so the guide grid must restart at this block
        // too, not just wherever the running content height next crosses a page multiple.
        if (forceBreakBeforeNext) {
          const top = block.offsetTop;
          if (top < nextBoundary) block.style.marginTop = `${nextBoundary - top}px`;
          else nextBoundary = top;
          boundaries.push(nextBoundary);
          boundaryIsRealBreak.push(true);
          nextBoundary += contentPx;
          forceBreakBeforeNext = false;
        }

        const top = block.offsetTop;
        const bottom = top + block.offsetHeight;

        // A block that starts before the next boundary but ends after it would be sliced in half by
        // the guide band. Push it (and everything after it, via the reflow this margin causes) down
        // to start exactly at that boundary — unless the block is itself taller than a page, which
        // no amount of pushing can fix, so it is left to overflow onto the following page as-is.
        // `boundaries` records the true cut line here, unaffected by the extra visual gap applied
        // below — `pageGuideTops` feeds both `exportDocumentPdf`'s slicing and floating-image
        // placement, so it must stay the real page-content boundary, not the gap-inflated one.
        if (top < nextBoundary && bottom > nextBoundary && block.offsetHeight <= contentPx) {
          block.style.marginTop = `${nextBoundary - top}px`;
          boundaries.push(nextBoundary);
          boundaryIsRealBreak.push(true);
          nextBoundary += contentPx;
        } else {
          while (bottom > nextBoundary) {
            // This boundary falls inside the current (oversized) block's own height range, not at a
            // clean edge between two blocks — mark it so the page-background layer merges the two
            // "pages" either side of it into one taller box instead of drawing a seam mid-block.
            boundaries.push(nextBoundary);
            boundaryIsRealBreak.push(nextBoundary >= bottom);
            nextBoundary += contentPx;
          }
        }

        if (block.hasAttribute("data-page-break")) forceBreakBeforeNext = true;
      }

      // Second pass: add a purely visual gap on top of the exact-boundary push above, so
      // consecutive pages read as separate sheets with real space between them instead of text
      // touching the page background boundary. Kept separate from the boundary math above (which
      // stays exact) rather than folding the gap into `marginTop` directly, so `pageGuideTops`
      // never drifts from the true cut line. The gap amount reads from a CSS custom property
      // (`--tapiz-doc-page-gap`) rather than a literal px string, so `.tapiz-doc-exporting` can
      // collapse it back to 0 purely in CSS — no JS re-run needed before html2canvas captures.
      for (const block of blocks) {
        const marginTop = parseFloat(block.style.marginTop || "0");
        if (marginTop > 0) block.style.marginTop = `calc(${marginTop}px + var(--tapiz-doc-page-gap, 0px))`;
      }

      setPageGuideTops(boundaries);
      setPageBoundaryIsReal(boundaryIsRealBreak);
      // `contentEl` (`.ProseMirror`) is what `block.offsetTop` above is measured against, and
      // `.tapiz-doc-sheet` (`sheetElRef`) is what the page-background boxes below are positioned
      // against. `.tapiz-doc-flow` (`measureRef`) sits directly inside `.tapiz-doc-sheet-body-scroll`
      // (itself a direct, unoffset child of `.tapiz-doc-sheet`), so summing the two local `offsetTop`
      // reads gives the conversion without walking the ancestor chain or worrying about the `zoom`
      // CSS property, since `offsetTop` is always reported in unscaled local layout units.
      if (measureRef.current) setFlowOffsetTop(measureRef.current.offsetTop + contentEl.offsetTop);
      const total = boundaries.length + 1;
      pageCountRef.current = total;
      setPageCount(total);
      // The outer scroll shell is never itself scaled by `--doc-zoom` (only `.tapiz-doc-sheet` is),
      // so its `scrollTop` is real screen pixels while `contentPx`/`pageGuideTops` are unzoomed
      // content-local units — dividing by the current zoom converts scrollTop back to that space.
      const currentZoom = zoomRef.current;
      const nextPage = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / (contentPx * currentZoom)) + 1));
      setCurrentPage(nextPage);
    };

    applyPageBreaks();
    const onScroll = () => {
      setCurrentPage((prev) => {
        const total = pageCountRef.current;
        const currentZoom = zoomRef.current;
        const next = Math.min(total, Math.max(1, Math.floor(viewport.scrollTop / (contentPx * currentZoom)) + 1));
        return prev === next ? prev : next;
      });
    };

    // Debounced: applyPageBreaks itself writes margin-top, which triggers another resize — without
    // coalescing, that self-triggered pass would run synchronously inside the observer callback.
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
    // `scrollShellRef` is a ref object passed down from `DocumentEditorTiptap` — stable across
    // renders like any ref, so it deliberately isn't a dependency here (same convention as other
    // refs in this component).
  }, [editor, contentPx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kept current for `DocumentEditor.tsx`'s export button, which reads the latest handle from a
  // ref at click time rather than this component pushing an export itself (see the `Props` doc).
  useEffect(() => {
    const sheetEl = sheetElRef.current;
    if (!sheetEl || !onExportHandleChange) return;
    const [pw, ph] = PAGE_DIMS[pageConfig.size ?? "A4"] ?? PAGE_DIMS["A4"];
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

  /*
   * One background box per REAL page break, positioned in `.tapiz-doc-sheet` local coordinates (the
   * ancestor `.tapiz-doc-page-backgrounds` layer is `inset: 0` against it). `pageGuideTops` stays the
   * true, gap-free content boundary (flow-local, matching `block.offsetTop`) for PDF export and
   * floating images — the gap term added below only affects where these decorative boxes are drawn,
   * not that shared value.
   *
   * `pageBoundaryIsReal[i]` is false where `pageGuideTops[i]` falls in the middle of a single block
   * taller than one page's content height (an oversized image/table/paragraph that pagination cannot
   * cleanly split — see `applyPageBreaks`). Drawing a box seam there would cut straight through that
   * block, which is exactly what made oversized content visibly bleed across a page edge into the
   * next page's white box. Skipping those boundaries merges the pages on either side into one taller
   * box that fully contains the oversized block instead — pagination for THAT block stays imperfect
   * (it still spans what would otherwise be two pages), but content never renders outside any box.
   *
   * Box 1 starts at the sheet's own top (`0`), not `flowOffsetTop`, so it also covers the header band
   * above `.tapiz-doc-flow`. The last box's `bottom: 0` (rather than a computed height) lets it
   * stretch to cover the footer for free, since the layer itself is sized to the sheet's full natural
   * (auto) height.
   */
  const realBoundaries = pageGuideTops.filter((_, i) => pageBoundaryIsReal[i] !== false);
  const pageBoxes = Array.from({ length: realBoundaries.length + 1 }, (_, index) => {
    const page = index + 1;
    const top = page === 1 ? 0 : flowOffsetTop + realBoundaries[page - 2] + PAGE_GAP_PX * (page - 1);
    const isLast = page === realBoundaries.length + 1;
    if (isLast) return { top, bottom: 0 };
    const bottom = flowOffsetTop + realBoundaries[page - 1] + PAGE_GAP_PX * (page - 1);
    return { top, height: bottom - top };
  });

  return (
    <div
      ref={sheetShellRef}
      className="tapiz-doc-sheet-shell"
      style={{
        "--doc-zoom": zoom,
        // Quoted because the value lands in a CSS `content:` property.
        "--doc-page-break-label": JSON.stringify(t("layout.pageBreak")),
        ...resolvePageCssVars(pageConfig),
      } as React.CSSProperties}
    >
      <div ref={sheetElRef} className="tapiz-doc-sheet">
        {/* Real, separate-looking page boxes behind the continuous content — see documentSheet.css.
            Rendered before the content so it paints behind it (z-index 0 vs 1), not because of DOM
            order semantics. */}
        {pageBoxes.length > 0 ? (
          <div className="tapiz-doc-page-backgrounds" aria-hidden="true">
            {pageBoxes.map((box, index) => (
              <div
                key={index}
                className="tapiz-doc-page-bg"
                style={"height" in box ? { top: `${box.top}px`, height: `${box.height}px` } : { top: `${box.top}px`, bottom: `${box.bottom}px` }}
              />
            ))}
          </div>
        ) : null}
        {/* Header, content and footer all live in normal document flow, stacked and scrolled by the
            outer `.tapiz-doc-scroll-shell` (see `DocumentEditorTiptap.tsx`) instead of an inner
            scroll container, so several pages are visible in sequence as the user scrolls, Word-style.
            PDF export rasterizes this same DOM (see `exportDocumentPdf.ts`), so there is only ever one
            header/footer renderer. Plain <div>s (not <header>/<footer>) so the global
            `header { background: ink }` theme rule cannot tint these white paper bands. */}
        <div className="tapiz-doc-sheet-body-scroll">
          {/* The paper shows only what the author actually put on it: an unconfigured header/footer
              renders nothing rather than a grey label, which would read as page content and print
              as a surprise. Both bands are configured from their ribbon tabs, not from the sheet. */}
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

          <div
            ref={measureRef}
            className="tapiz-doc-flow"
            onContextMenu={openContextMenu}
          >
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
