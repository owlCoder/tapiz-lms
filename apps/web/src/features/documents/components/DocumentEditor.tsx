import { useCallback, useEffect, useRef, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ConfirmDialog, Download, Info, Maximize, Minimize, Pdf, RefreshCw, Save, SidePanel } from "@tapizlabs/ui";
import { DocsLogoMark } from "./DocsLogoMark";
import type { Editor } from "@tiptap/react";
import { useDocument } from "../hooks/useDocument";
import { useSubjectAssistants } from "../../subjects";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentPresence } from "../hooks/useDocumentPresence";
import { useAuth } from "../../auth/hooks/useAuth";
import { PresenceBar } from "../../../shared/components/ui/PresenceBar";
import { InlineImageLibraryPanel } from "../../../shared/components/InlineImageLibraryPanel";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import type { TiptapDoc } from "../models/DocumentContent";
import { EMPTY_DOC } from "../models/DocumentContent";
import type { PageConfig, HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import { useDocumentTitleEdit } from "../hooks/useDocumentTitleEdit";
import { useDocumentKeyboardShortcuts } from "../hooks/useDocumentKeyboardShortcuts";
import { useInlineImages, INLINE_IMAGE_ACCEPT } from "../../../shared/hooks/useInlineImages";
import { collectImageFileIds } from "../models/DocumentContent";
import { documentService } from "@tapizlabs/sdk/documents";
import type { InlineImageLibraryItemDto } from "@tapizlabs/sdk/contracts";
import { useToast } from "../../../shared/hooks/useToast";
import { DocumentEditorTiptap, type DocumentExportHandle } from "./DocumentEditorTiptap";
import { exportDocumentPdf } from "./editor/exportDocumentPdf";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentPdfConfigPanel } from "./DocumentPdfConfigPanel";
import { LinkDialog } from "./editor/LinkDialog";
import { DocumentToolbar } from "./DocumentToolbar";
import { HelpPanel } from "./editor/HelpPanel";
import "./editor/documentRibbon.css";
import { RibbonTabs } from "./editor/RibbonTabs";
import { type RibbonTab } from "./editor/ribbonTabTypes";
import { LayoutRibbon } from "./editor/LayoutRibbon";
import { ReviewPanel } from "./editor/ReviewPanel";
import { FindReplacePanel } from "./editor/FindReplacePanel";
import { ReferencesPanel } from "./editor/ReferencesPanel";
import { useTapizFullscreen } from "../../../shared/hooks/useTapizFullscreen";

interface Props {
  documentId: number;
  /** Returns to the browser, mirroring the Decks toolbar's back action. */
  onBack: () => void;
}

/** Square icon button of the top bar, matching the Decks toolbar's `ToolButton`. */
function ToolButton({ onClick, title, disabled, active = false, children }: {
  onClick: () => void;
  title: string;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active || undefined}
      disabled={disabled}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        active ? "bg-primary-300/10 text-primary-300" : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      {children}
    </button>
  );
}

/* Top-bar command glyphs - thematic icon set (lucide-style, currentColor). */
function UndoGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function RedoGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </svg>
  );
}


/** Container: loads a document, manages the edit lease + autosave, and exposes title/PDF actions. */
export function DocumentEditor({ documentId, onBack }: Props) {
  const { t } = useTranslation(["documents", "common"]);
  const { showToast } = useToast();
  const { data: doc, isLoading } = useDocument(documentId);

  const canEditPermission =
    doc?.permission === "owner" || doc?.permission === "edit" || doc?.permission === "subject";
  const { state: leaseState, sessionId, canEdit } = useDocumentLease(documentId, !!canEditPermission);

  const { user } = useAuth();
  const presenceMembers = useDocumentPresence(documentId, {
    name: [user?.firstName, user?.lastName].filter(Boolean).join(" "),
    assistantId: user?.sub ?? null,
    editing: canEdit && leaseState === "held",
  });
  const editable = canEdit;

  const draftRef = useRef<DocumentDraft>({
    content: EMPTY_DOC, headerConfig: {}, footerConfig: {}, pageConfig: {},
  });
  const [headerConfig, setHeaderConfig] = useState<DocumentDraft["headerConfig"]>({});
  const [footerConfig, setFooterConfig] = useState<DocumentDraft["footerConfig"]>({});
  const [pageConfig, setPageConfig] = useState<PageConfig>({});
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isImageLibraryOpen, setIsImageLibraryOpen] = useState(false);
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [, setEditorTick] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  /** Link dialog: `href`/`text` are snapshotted when it opens, not read live from the selection. */
  const [linkState, setLinkState] = useState<{ open: boolean; href: string; text: string }>({
    open: false, href: "", text: "",
  });
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingArchive, setExportingArchive] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const {
    isFullscreen: editorFullscreen,
    transitionClassName: fullscreenTransitionClass,
    toggle: toggleEditorFullscreen,
  } = useTapizFullscreen(shellRef);

  const { urlFor, uploadImage, ensureResolved, isResolving: imagesLoading, validate } = useInlineImages({
    upload: (file) => documentService.uploadImage(documentId, file).then((r) => r.data),
    resolveUrl: (fileId) => documentService.getImageUrl(documentId, fileId).then((r) => r.data.url),
  });

  const loadImageLibrary = useCallback(
    (subjectId: number) => documentService.listImageLibrary(subjectId).then((response) => response.data),
    [],
  );
  const deleteImageLibraryItem = useCallback(
    (subjectId: number, fileId: string) => documentService.deleteLibraryImage(subjectId, fileId).then(() => undefined),
    [],
  );

  const { status, markDirty, flush } = useDocumentAutosave(documentId, draftRef, sessionId, editable);

  // After a 409 (lease lost/taken) further typing can never be saved, so lock the editor to avoid
  // a data-loss trap. The lease refresh tick will resolve the lease state shortly after.
  const editorEditable = editable && status !== "conflict";

  const { titleEditing, titleDraft, titleInputRef, setTitleDraft, onTitleDoubleClick, commitTitleRename, onTitleKeyDown } =
    useDocumentTitleEdit({ documentId, doc, editorEditable });

  // Reset word count when document switches so stale count from previous doc is not shown.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setWordCount(0);
  }, [documentId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Seed the draft/state when the document loads or switches.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!doc) return;
    draftRef.current = {
      content: doc.content ?? EMPTY_DOC,
      headerConfig: doc.headerConfig ?? {},
      footerConfig: doc.footerConfig ?? {},
      pageConfig: doc.pageConfig ?? {},
    };
    setHeaderConfig(doc.headerConfig ?? {});
    setFooterConfig(doc.footerConfig ?? {});
    setPageConfig(doc.pageConfig ?? {});
  }, [doc]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const onContentChange = useCallback((content: TiptapDoc) => {
    draftRef.current = { ...draftRef.current, content };
    markDirty();
  }, [markDirty]);

  const onHeaderFooterChange = useCallback((next: { headerConfig: HeaderConfig; footerConfig: FooterConfig }) => {
    setHeaderConfig(next.headerConfig);
    setFooterConfig(next.footerConfig);
    draftRef.current = { ...draftRef.current, ...next };
    markDirty();
  }, [markDirty]);

  const onPageConfigChange = useCallback((next: PageConfig) => {
    setPageConfig(next);
    draftRef.current = { ...draftRef.current, pageConfig: next };
    markDirty();
  }, [markDirty]);

  const onEditorReady = useCallback((editor: Editor | null) => {
    setEditorInstance(editor);
  }, []);

  useEffect(() => {
    if (!editorInstance) return;
    const update = () => {
      setWordCount(editorInstance.storage?.characterCount?.words?.() ?? 0);
      // Undo/redo availability changes on every transaction (also formatting-only
      // ones that keep the word count identical), so always trigger a rerender.
      setEditorTick((tick) => tick + 1);
    };
    update();
    editorInstance.on("transaction", update);
    return () => { editorInstance.off("transaction", update); };
  }, [editorInstance]);

  /*
   * Only a genuinely unsaved document is worth the browser's native leave prompt. "saving" is
   * excluded deliberately: a request already in flight is sent with `keepalive` and completes even
   * after unload, so warning about it produced the dialog on almost every refresh (autosave leaves
   * the doc briefly dirty after nearly every keystroke) and trained the user to dismiss it. The
   * `visibilitychange` flush in `useDocumentAutosave` normally clears "dirty" before this runs at all.
   */
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (status === "dirty") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [status]);

  /** Opens the reusable subject media library; its upload button drives the existing file input. */
  const onImageClick = useCallback(() => {
    if (!editorEditable) return;
    setIsImageLibraryOpen(true);
  }, [editorEditable]);

  /*
   * Link dialog. The href is read when opening rather than on every render so the dialog keeps
   * showing what the user is editing even as the selection shifts underneath it.
   */
  const onLinkClick = useCallback(() => {
    if (!editable || !editorInstance) return;
    const { from, to } = editorInstance.state.selection;
    setLinkState({
      open: true,
      href: (editorInstance.getAttributes("link").href as string | undefined) ?? "",
      text: editorInstance.state.doc.textBetween(from, to, " "),
    });
  }, [editable, editorInstance]);

  const applyLink = useCallback((href: string) => {
    if (!editorInstance) return;
    const { from, to } = editorInstance.state.selection;
    const chain = editorInstance.chain().focus();
    // With nothing selected there is no text to carry the mark, so insert the URL as its own
    // linked text rather than silently doing nothing.
    if (from === to && !editorInstance.isActive("link")) {
      chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      chain.extendMarkRange("link").setLink({ href }).run();
    }
    setLinkState((state) => ({ ...state, open: false }));
  }, [editorInstance]);

  const removeLink = useCallback(() => {
    editorInstance?.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkState((state) => ({ ...state, open: false }));
  }, [editorInstance]);

  const onImageSelected = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset immediately so picking the same file twice in a row still fires a change event.
    e.target.value = "";
    if (!file) return;

    const problem = validate(file);
    if (problem) {
      showToast(problem === "size" ? t("editor.imageTooLarge") : t("editor.imageWrongType"), false);
      return;
    }

    setUploadingImage(true);
    try {
      const { fileId, width, height } = await uploadImage(file);
      // Portrait images would overflow the text column at full width, so cap those at 60%.
      const isPortrait = width !== null && height !== null && height > width;
      editorInstance?.chain().focus().setStorageImage({
        fileId,
        width: isPortrait ? 60 : 100,
        alt: file.name,
      }).run();
      setIsImageLibraryOpen(false);
    } catch {
      showToast(t("editor.imageUploadFailed"), false);
    } finally {
      setUploadingImage(false);
    }
  }, [validate, uploadImage, editorInstance, showToast, t]);

  const onLibraryImageInsert = useCallback((item: InlineImageLibraryItemDto) => {
    if (!editorInstance || !editorEditable) return;
    ensureResolved([item.fileId]);
    editorInstance.chain().focus().setStorageImage({
      fileId: item.fileId,
      width: 100,
      alt: item.name,
    }).run();
    setIsImageLibraryOpen(false);
  }, [editorEditable, editorInstance, ensureResolved]);

  // Resolve every image already in the loaded document, so they paint on first render rather than
  // appearing one by one as the user scrolls past them.
  useEffect(() => {
    if (doc?.content) ensureResolved(collectImageFileIds(doc.content as TiptapDoc));
  }, [doc?.content, ensureResolved]);

  const onManualSave = useCallback(() => {
    void flush();
  }, [flush]);

  /*
   * Leaving the editor is in-app navigation, so it never reaches the browser's native leave prompt
   * and can be confirmed with our own dialog. Only a genuinely unsaved document asks: a clean one
   * (or a read-only view, which cannot have pending edits) goes straight back.
   */
  const onBackClick = useCallback(() => {
    if (status === "dirty" && editorEditable) {
      setConfirmLeave(true);
      return;
    }
    onBack();
  }, [status, editorEditable, onBack]);

  const onSaveAndLeave = useCallback(async () => {
    setLeaving(true);
    try {
      await flush();
    } catch {
      // Leave the user in the editor with the dialog closed rather than discarding their work
      // silently; the status pill still shows the document as unsaved.
      showToast(t("errors.generic"), false);
      setLeaving(false);
      setConfirmLeave(false);
      return;
    }
    setLeaving(false);
    setConfirmLeave(false);
    onBack();
  }, [flush, onBack, showToast, t]);

  /*
   * Flushes pending edits before exporting: the PDF is rendered from the draft in memory, so an
   * unsaved paragraph would otherwise be missing from the file the user just downloaded.
   */
  /*
   * Flushes first for the same reason as the PDF export: the archive is built server-side from the
   * persisted document, so an unsaved paragraph would be missing from the file just downloaded.
   */
  const onDownloadArchive = useCallback(async () => {
    if (!doc) return;
    setExportingArchive(true);
    try {
      await flush();
      await documentService.downloadArchive(doc.id, doc.title);
      showToast(t("export.archiveSuccess"), true);
    } catch {
      showToast(t("export.archiveError"), false);
    } finally {
      setExportingArchive(false);
    }
  }, [doc, flush, showToast, t]);

/*
   * Client-side raster export, not a server round-trip and not `window.print()`. The print-dialog
   * approach was rejected: the dialog itself (destination picker, "More settings" margin/header-
   * footer controls, the browser's own page-URL/date footer) is owned entirely by the browser, with
   * no CSS or JS hook to skip it or suppress its chrome — it cannot produce a one-click download.
   * `html2canvas-pro` (the actively-maintained fork; plain `html2canvas` does not resolve modern CSS
   * color functions like `color-mix()`, which the design system's tokens use throughout) rasterizes
   * the real `.tapiz-doc-sheet` DOM, and `exportDocumentPdf` slices that bitmap into jsPDF pages at
   * the same `pageGuideTops` the on-screen page-guide bands already use. Trade-off, accepted
   * deliberately: exported text is an image, not selectable — see `exportDocumentPdf.ts`.
   */
  const exportHandleRef = useRef<DocumentExportHandle | null>(null);
  const onExportHandleChange = useCallback((handle: DocumentExportHandle | null) => {
    exportHandleRef.current = handle;
  }, []);

  const onDownloadPdf = useCallback(async () => {
    if (!doc) return;
    const handle = exportHandleRef.current;
    if (!handle) return;
    // Guards the same race the disabled button prop below prevents in the normal click path: an
    // image whose signed URL hasn't resolved yet renders as a broken placeholder, and that broken
    // bitmap is exactly what `exportDocumentPdf`'s html2canvas capture would freeze into the file.
    if (imagesLoading) {
      showToast(t("editor.imagesStillLoading"), false);
      return;
    }
    setExportingPdf(true);
    try {
      await flush();
      await exportDocumentPdf({
        sheetEl: handle.sheetEl,
        pageGuideTops: handle.pageGuideTops,
        pageWidthMm: handle.pageWidthMm,
        pageHeightMm: handle.pageHeightMm,
        fileName: `${doc.title || t("templates.defaultTitle")}.pdf`,
      });
    } catch {
      showToast(t("errors.generic"), false);
    } finally {
      setExportingPdf(false);
    }
  }, [doc, flush, showToast, t, imagesLoading]);

  /*
   * Ctrl/Cmd+S is intercepted in the editor whether or not the document is currently writable. The
   * hook still swallows the keystroke when `onSave` is absent: letting the browser's "save page as
   * HTML" dialog through on a read-only document is far more jarring than the shortcut quietly
   * doing nothing, and read-only is often temporary (waiting on someone else's edit lease).
   */
  useDocumentKeyboardShortcuts({ setActiveTab, onSave: editorEditable ? onManualSave : undefined });

  /*
   * Names for the read-only notices. Reuses the subject-assistants query (5 min staleTime) rather
   * than widening the document response with names only these strings need.
   */
  const { data: subjectAssistants = [] } = useSubjectAssistants(doc?.subjectId ?? null);
  const nameOf = (assistantId: number | null | undefined): string | null => {
    if (assistantId == null) return null;
    const member = subjectAssistants.find((m) => m.id === assistantId);
    return member ? `${member.firstName} ${member.lastName}` : null;
  };

  /*
   * Reason shown in the status pill when editing is blocked. Only transient lease reasons belong
   * here: naming the current holder is what makes the pill actionable instead of a bare "locked".
   * The only permanent read-only grant is an explicit `view` share. Subject access is editable;
   * the legacy `subject` value is treated as editable above for compatibility with older APIs.
   */
  const readOnlyNotice = (() => {
    if (!doc || !canEditPermission) return null;
    if (leaseState === "denied") {
      const holder = nameOf(doc.editingByAssistantId);
      return holder ? t("status.beingEditedBy", { name: holder }) : t("status.beingEdited");
    }
    if (leaseState === "lost" || status === "conflict") return t("status.leaseLost");
    return null;
  })();

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-ink-300/65">
        <PageLoadingState />
      </div>
    );
  }
  if (!doc) return <div className="flex flex-1 items-center justify-center bg-ink-300/50 p-8 text-sm text-txt-3">{t("notFound")}</div>;

  return (
    <div
      ref={shellRef}
      // The workspace shell already provides the card treatment (rounding, border, elevation), so
      // the editor fills it flush rather than nesting a second rounded surface inside it. In
      // fullscreen the shell IS the viewport, so the fill is made opaque - a translucent surface
      // has no page behind it once the element is promoted to the browser's fullscreen layer.
      className={`${fullscreenTransitionClass} flex min-h-0 flex-1 flex-col overflow-hidden ${
        editorFullscreen ? "h-screen bg-ink-300" : "bg-ink-300/70"
      }`}
    >
      <div className="relative z-30 shrink-0 border-b border-border/60 bg-ink-100/95 backdrop-blur">
        {/* Fixed height (not min-h), mirroring the Decks toolbar: the presence bar, word count and
            save indicator all appear and disappear with state, and a content-driven header nudged
            the whole document down every time one of them showed up. */}
        <div className="tapiz-doc-editor-topbar flex h-14 items-center gap-3 px-3 py-2 text-txt-1">
          <button
            type="button"
            onClick={onBackClick}
            title={t("actions.back")}
            aria-label={t("actions.back")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-300 hover:text-txt-1"
          >
            <ChevronLeft size={17} />
          </button>
          <span
            className="tapiz-doc-editor-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300"
            title={t("help.appName")}
          >
            <DocsLogoMark size={16} />
          </span>
          <div className="tapiz-doc-editor-title min-w-0">
            {titleEditing ? (
              <input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => { void commitTitleRename(); }}
                onKeyDown={onTitleKeyDown}
                className="w-56 min-w-0 rounded-lg border border-primary-300/35 bg-ink-200/70 px-2 py-1 text-sm text-txt-1 outline-none"
              />
            ) : (
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className={`min-w-0 truncate text-sm font-semibold text-txt-1 ${editorEditable ? "cursor-text" : "cursor-default"}`}
                  onDoubleClick={onTitleDoubleClick}
                  title={doc.title}
                >
                  {doc.title}
                </div>
                {doc.permission === "view" ? (
                  <span className="shrink-0 rounded-md border border-border/55 bg-ink-300/55 px-1.5 py-0.5 text-3xs font-semibold text-txt-3">
                    {t("access.viewOnlyShort")}
                  </span>
                ) : null}
              </div>
            )}
            <div className="mt-0.5 flex items-center gap-1.5">
              <SaveStatusIndicator status={status} leaseState={leaseState} reason={readOnlyNotice} />
            </div>
          </div>
          <div className="tapiz-doc-editor-history flex shrink-0 items-center gap-1 border-l border-border/60 pl-2">
            <ToolButton
              onClick={() => editorInstance?.chain().focus().undo().run()}
              title={`${t("editor.undo")} (Ctrl+Z)`}
              disabled={!editorInstance?.can().undo()}
            >
              <UndoGlyph />
            </ToolButton>
            <ToolButton
              onClick={() => editorInstance?.chain().focus().redo().run()}
              title={`${t("editor.redo")} (Ctrl+Y)`}
              disabled={!editorInstance?.can().redo()}
            >
              <RedoGlyph />
            </ToolButton>
            <ToolButton
              onClick={onManualSave}
              title={`${t("actions.saveNow")} (Ctrl+S)`}
              disabled={!editorEditable}
            >
              <Save size={15} />
            </ToolButton>
          </div>

          <div className="tapiz-doc-editor-actions ml-auto flex shrink-0 items-center gap-1">
            {editorInstance && wordCount > 0 && (
              <span className="mr-1 hidden rounded-md bg-ink-200/70 px-2 py-1 text-xs text-txt-3 lg:inline-flex">
                {wordCount} {t("review.words").toLowerCase()}
              </span>
            )}
            <PresenceBar members={presenceMembers} namespace="documents" />
            <ToolButton
              onClick={onDownloadPdf}
              title={
                exportingPdf
                  ? t("actions.exportPdfBusy")
                  : imagesLoading
                    ? t("editor.imagesStillLoading")
                    : t("actions.exportPdf")
              }
              disabled={exportingPdf || imagesLoading}
            >
              {exportingPdf
                ? <RefreshCw size={15} className="animate-spin" />
                : <Pdf size={15} />}
            </ToolButton>
            {/* Portable `.tapizdoc` - the document plus its images, re-importable anywhere. */}
            <ToolButton
              onClick={onDownloadArchive}
              title={exportingArchive ? t("actions.exportArchiveBusy") : t("actions.exportArchive")}
              disabled={exportingArchive}
            >
              {exportingArchive
                ? <RefreshCw size={15} className="animate-spin" />
                : <Download size={15} />}
            </ToolButton>
            <span className="mx-1 h-6 w-px bg-border/60" />
            <ToolButton onClick={() => setIsHelpOpen(true)} title={t("ribbon.help")}>
              <Info size={15} />
            </ToolButton>
            <ToolButton
              onClick={toggleEditorFullscreen}
              title={editorFullscreen ? t("ribbon.exitFullscreen") : t("ribbon.fullscreen")}
              active={editorFullscreen}
            >
              {editorFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
            </ToolButton>
          </div>
        </div>
        <RibbonTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      {/* ── Tab content ──────────────────────────────────────────────────────
          The editor is always mounted (key={documentId} remounts only on doc
          change, not on tab change). Panels render above the editor.

          One flex column, not two nested ones: the outer wrapper here was not
          itself `display:flex`, so the editor's `flex-1 min-h-0` had no flex
          parent to size against, its height collapsed to content, and the
          sheet's internal scroll had nothing to scroll within.

          The `key={activeTab}` wrapper is deliberate: remounting on every tab
          change is what replays the entrance animation, and the fixed-height
          ribbon means the sheet below never moves while it plays. */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          key={activeTab}
          className="tapiz-doc-ribbon-panel tapiz-doc-ribbon shrink-0 border-b border-border/45 bg-ink-200/55"
        >
          {activeTab === "review" && (
            <>
              <ReviewPanel editor={editorInstance} />
              <FindReplacePanel editor={editorInstance} editable={editorEditable} />
            </>
          )}
          {activeTab === "references" && <ReferencesPanel editor={editorInstance} />}
          {(activeTab === "home" || activeTab === "insert") && editorEditable && editorInstance && (
            <DocumentToolbar editor={editorInstance} onImageClick={onImageClick} mode={activeTab} imageUploading={uploadingImage} onLinkClick={onLinkClick} />
          )}
          {(activeTab === "header" || activeTab === "footer") && (
            <DocumentPdfConfigPanel
              section={activeTab}
              header={headerConfig}
              footer={footerConfig}
              editable={editorEditable}
              onChange={onHeaderFooterChange}
            />
          )}
          {activeTab === "layout" && (
            <LayoutRibbon
              pageConfig={pageConfig}
              editable={editorEditable}
              editor={editorInstance}
              onChange={onPageConfigChange}
            />
          )}
        </div>
        <DocumentEditorTiptap
          key={documentId}
          content={doc.content ?? EMPTY_DOC}
          editable={editorEditable}
          header={headerConfig}
          footer={footerConfig}
          pageConfig={pageConfig}
          onChange={onContentChange}
          onReady={onEditorReady}
          resolveImageUrl={urlFor}
          imagesLoading={imagesLoading}
          onExportHandleChange={onExportHandleChange}
        />
        {/* Hidden picker driven by the media library's upload button. */}
        <input
          ref={fileInputRef}
          type="file"
          accept={INLINE_IMAGE_ACCEPT}
          className="hidden"
          onChange={(e) => { void onImageSelected(e); }}
        />
      </div>

      <InlineImageLibraryPanel
        isOpen={isImageLibraryOpen}
        subjectId={doc.subjectId}
        uploading={uploadingImage}
        canEdit={editorEditable}
        loadItems={loadImageLibrary}
        deleteItem={deleteImageLibraryItem}
        urlFor={urlFor}
        ensureResolved={ensureResolved}
        onUpload={() => fileInputRef.current?.click()}
        onInsert={onLibraryImageInsert}
        onClose={() => setIsImageLibraryOpen(false)}
      />

      {/*
        The in-app counterpart to the browser's unload prompt, for the one exit we control.

        `ConfirmDialog` is deliberately two-button, and the design guidelines forbid a page-local
        modal, so "leave without saving" is not offered as a third action: the primary saves, and
        cancel simply keeps the user in the editor with their work intact. Discarding is still
        reachable, just not one careless click away - which is the right weighting for the only
        irreversible outcome here.
      */}
      {confirmLeave ? (
        <ConfirmDialog
          open
          title={t("dialogs.unsavedTitle")}
          description={t("dialogs.unsavedDescription")}
          icon={<Save size={20} />}
          confirmLabel={t("dialogs.unsavedSaveAndLeave")}
          cancelLabel={t("dialogs.unsavedCancel")}
          loading={leaving}
          onConfirm={() => { void onSaveAndLeave(); }}
          onCancel={() => setConfirmLeave(false)}
        />
      ) : null}

      <LinkDialog
        isOpen={linkState.open}
        initialHref={linkState.href}
        selectedText={linkState.text}
        onClose={() => setLinkState((state) => ({ ...state, open: false }))}
        onSubmit={applyLink}
        onRemove={removeLink}
      />

      <SidePanel
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        title={t("help.panelTitle")}
        subtitle={t("help.panelSubtitle")}
        icon={<Info size={20} />}
        closeLabel={t("common:close")}
      >
        <HelpPanel />
      </SidePanel>
    </div>
  );
}
