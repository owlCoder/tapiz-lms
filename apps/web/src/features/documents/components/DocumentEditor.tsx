import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, EmptyState, FileText, Save } from "@stative/ui";
import type { Editor } from "@tiptap/react";
import { documentService } from "@stative/sdk/documents";
import type { InlineImageLibraryItemDto } from "@stative/sdk/contracts";
import { InlineImageLibraryPanel } from "../../../shared/components/InlineImageLibraryPanel";
import { FileStorageNotice } from "../../../shared/components/shared/FileStorageNotice";
import { getApiErrorCode, useApiError } from "../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../shared/hooks/useFileStorageOff";
import { useStorageErrorText } from "../../../shared/hooks/useStorageErrorText";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useInlineImages, INLINE_IMAGE_ACCEPT } from "../../../shared/hooks/useInlineImages";
import { useTapizFullscreen } from "../../../shared/hooks/useTapizFullscreen";
import { useToast } from "../../../shared/hooks/useToast";
import { useSubjectAssistants } from "../../subjects";
import { useDocument } from "../hooks/useDocument";
import { useDocumentAutosave, type DocumentDraft } from "../hooks/useDocumentAutosave";
import { useDocumentKeyboardShortcuts } from "../hooks/useDocumentKeyboardShortcuts";
import { useDocumentLease } from "../hooks/useDocumentLease";
import { useDocumentTitleEdit } from "../hooks/useDocumentTitleEdit";
import type { PageConfig, HeaderConfig, FooterConfig } from "../models/DocumentConfig";
import { EMPTY_DOC, collectImageFileIds, type TiptapDoc } from "../models/DocumentContent";
import { DocumentEditorTiptap, type DocumentExportHandle } from "./DocumentEditorTiptap";
import { exportDocumentPdf } from "./editor/exportDocumentPdf";
import { FindCard } from "./editor/FindCard";
import { LinkDialog } from "./editor/LinkDialog";
import { DocumentPanel } from "./panel/DocumentPanel";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { DocumentRibbon } from "./word/DocumentRibbon";
import { DocumentTitleBar } from "./word/DocumentTitleBar";
import { NavigationPane } from "./word/NavigationPane";
import "./documentsWorkspace.css";

interface Props {
  documentId: number;
  /** Returns to the gallery. */
  onBack: () => void;
}

/** Container: loads a document, manages the edit lease + autosave, and exposes title/PDF actions. */
export function DocumentEditor({ documentId, onBack }: Props) {
  const { t } = useTranslation(["documents", "common"]);
  const { showToast } = useToast();
  const storageErrorText = useStorageErrorText();
  const { data: doc, isLoading, error: loadError } = useDocument(documentId);
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();

  const canEditPermission =
    doc?.permission === "owner" || doc?.permission === "edit" || doc?.permission === "subject";
  const { state: leaseState, sessionId, canEdit } = useDocumentLease(documentId, !!canEditPermission);

  const editable = canEdit;

  const draftRef = useRef<DocumentDraft>({
    content: EMPTY_DOC, headerConfig: {}, footerConfig: {}, pageConfig: {},
  });
  const [headerConfig, setHeaderConfig] = useState<DocumentDraft["headerConfig"]>({});
  const [footerConfig, setFooterConfig] = useState<DocumentDraft["footerConfig"]>({});
  const [pageConfig, setPageConfig] = useState<PageConfig>({});
  const [findOpen, setFindOpen] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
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

  const { status, markDirty, flush } = useDocumentAutosave(documentId, draftRef, sessionId, editable, doc?.contentVersion);

  // After a 409 (lease lost/taken, or a newer version saved elsewhere) further typing can never be
  // saved, so lock the editor to avoid a data-loss trap.
  const editorEditable = editable && status !== "conflict" && status !== "outdated";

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
    } catch (error) {
      showToast(await storageErrorText(error, t("editor.imageUploadFailed")), false);
    } finally {
      setUploadingImage(false);
    }
  }, [validate, uploadImage, editorInstance, showToast, t, storageErrorText]);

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
    if (!(await flush())) {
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
      // The archive is built from the stored copy, so an unsaved document would export stale text.
      if (!(await flush())) throw new Error("unsaved");
      await documentService.downloadArchive(doc.id, doc.title);
      showToast(t("export.archiveSuccess"), true);
    } catch (error) {
      showToast(await storageErrorText(error, t("export.archiveError")), false);
    } finally {
      setExportingArchive(false);
    }
  }, [doc, flush, showToast, t, storageErrorText]);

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
  const openFind = useCallback(() => setFindOpen(true), []);
  useDocumentKeyboardShortcuts({ onFind: openFind, onSave: editorEditable ? onManualSave : undefined });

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
    if (status === "outdated") return t("status.contentChanged");
    if (leaseState === "lost" || status === "conflict") return t("status.leaseLost");
    return null;
  })();

  if (isLoading) return <PageLoadingState />;
  if (!doc) {
    const code = getApiErrorCode(loadError);
    // The body is kept in file storage and cannot be read right now, so no editor is opened on it.
    return code === "FILE_STORAGE_UNAVAILABLE" || code === "DOCUMENT_CONTENT_UNAVAILABLE" || code === "STORAGE_DOWNLOAD_LIMIT_REACHED" ? (
      <EmptyState
        size="large"
        icon={<FileText />}
        title={resolveApiError(loadError)}
        description={t("contentUnavailableHint")}
        action={<Button variant="secondary" onClick={onBack}>{t("actions.back")}</Button>}
      />
    ) : <p className="p-8 text-center text-sm text-txt-3">{t("notFound")}</p>;
  }

  const title = titleEditing ? (
    <input
      ref={titleInputRef}
      value={titleDraft}
      aria-label={t("dialogs.documentNameLabel")}
      onChange={(event) => setTitleDraft(event.target.value)}
      onBlur={() => { void commitTitleRename(); }}
      onKeyDown={onTitleKeyDown}
      className="input-field h-7 w-72 max-w-full py-0 text-sm"
    />
  ) : (
    <button
      type="button"
      disabled={!editorEditable}
      onClick={onTitleDoubleClick}
      title={doc.title}
      className="block max-w-full truncate text-left text-sm font-semibold text-txt-1 enabled:cursor-text"
    >
      {doc.title}
    </button>
  );

  return (
    <div
      ref={shellRef}
      className={`${fullscreenTransitionClass} documents-editor flex min-h-0 w-full flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg)${editorFullscreen ? " is-fullscreen" : ""}`}
    >
      <DocumentTitleBar
        title={title}
        status={(
          <>
            {doc.permission === "view" && <span>{t("access.viewOnlyShort")}</span>}
            <SaveStatusIndicator status={status} leaseState={leaseState} reason={readOnlyNotice} />
          </>
        )}
        editable={editorEditable}
        canUndo={!!editorInstance?.can().undo()}
        canRedo={!!editorInstance?.can().redo()}
        onUndo={() => editorInstance?.chain().focus().undo().run()}
        onRedo={() => editorInstance?.chain().focus().redo().run()}
        fullscreen={editorFullscreen}
        exportingPdf={exportingPdf}
        exportingArchive={exportingArchive}
        pdfDisabled={imagesLoading}
        archiveDisabled={storageOff && collectImageFileIds(doc.content ?? EMPTY_DOC).length > 0}
        onBack={onBackClick}
        onFind={() => setFindOpen((open) => !open)}
        onSave={onManualSave}
        onExportPdf={() => { void onDownloadPdf(); }}
        onExportArchive={() => { void onDownloadArchive(); }}
        onToggleFullscreen={toggleEditorFullscreen}
      />
      <FileStorageNotice className="m-2" />
      {editorEditable && editorInstance && (
        <DocumentRibbon
          editor={editorInstance}
          imageUploading={uploadingImage}
          pageSetupOpen={propertiesOpen}
          onImage={onImageClick}
          onLink={onLinkClick}
          onPageSetup={() => setPropertiesOpen((open) => !open)}
        />
      )}

      <div className="relative flex min-h-0 flex-1">
        {editorInstance && <NavigationPane editor={editorInstance} />}
        <div className="relative flex min-w-0 flex-1 flex-col">
          {findOpen && editorInstance && <FindCard editor={editorInstance} editable={editorEditable} onClose={() => setFindOpen(false)} />}
          <DocumentEditorTiptap
            key={documentId}
            content={doc.content ?? EMPTY_DOC}
            editable={editorEditable}
            header={headerConfig}
            footer={footerConfig}
            pageConfig={pageConfig}
            words={wordCount}
            onChange={onContentChange}
            onReady={onEditorReady}
            resolveImageUrl={urlFor}
            imagesLoading={imagesLoading}
            onExportHandleChange={onExportHandleChange}
          />
        </div>
        {editorInstance && propertiesOpen && (
          <aside className="absolute inset-y-0 right-0 z-30 flex w-72 shrink-0 flex-col overflow-y-auto border-l border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-shadow-md) lg:static lg:shadow-none">
            <DocumentPanel
              editor={editorInstance}
              editable={editorEditable}
              header={headerConfig}
              footer={footerConfig}
              pageConfig={pageConfig}
              onBandsChange={onHeaderFooterChange}
              onPageChange={onPageConfigChange}
              onClose={() => setPropertiesOpen(false)}
            />
          </aside>
        )}
        {/* Hidden picker driven by the media library's upload button. */}
        <input
          ref={fileInputRef}
          type="file"
          accept={INLINE_IMAGE_ACCEPT}
          className="hidden"
          onChange={(event) => { void onImageSelected(event); }}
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

    </div>
  );
}
