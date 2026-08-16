import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useDeck, useDeckImageResolver, useDeckImages, useDeckLock, useDeckPdfExport, useDeckPresence, useDecksWorkspaceManager } from "../../hooks";
import { useAuth } from "../../../auth/hooks/useAuth";
import { PresenceBar } from "../../../../shared/components/ui/PresenceBar";
import { ArchiveImportSubjectDialog } from "../../../../shared/components/ArchiveImportSubjectDialog";
import { InlineImageLibraryPanel } from "../../../../shared/components/InlineImageLibraryPanel";
import type { Subject } from "../../../../shared/models/Subject";
import { DeckImageProvider } from "../canvas/DeckImageContext";
import { INLINE_IMAGE_ACCEPT } from "../../../../shared/hooks/useInlineImages";
import { useToast } from "../../../../shared/hooks/useToast";
import { DeckSidebar } from "../browser/DeckSidebar";
import { DeckShareDialog } from "../dialogs/DeckShareDialog";
import { DeckFolderNameDialog } from "../dialogs/DeckFolderNameDialog";
import { SlideSorter } from "../editor/SlideSorter";
import { SlideToolbar } from "../toolbar/SlideToolbar";
import { SlideNotesPane } from "../editor/SlideNotesPane";
import { DeckFindPanel } from "../editor/DeckFindPanel";
import type { DeckMatch } from "../editor/deckFind";
import { PresentationMode } from "../presentation/PresentationMode";
import { SlideCanvas } from "../canvas/SlideCanvas";
import { DeckPrintLayer } from "../canvas/DeckPrintLayer";
import { useDeckEditorManager } from "../editor/useDeckEditorManager";
import { useSlidesWorkspaceShortcuts } from "../editor/useSlidesWorkspaceShortcuts";
import { TemplateGallery } from "../toolbar/TemplateGallery";
import { DECK_TEMPLATES, getTemplateSlideCount } from "../../templates/deckTemplates";
import { DecksHelpPanel } from "../browser/DecksHelpPanel";
import { DecksEmptyState } from "../browser/DecksEmptyState";
import { useArchiveImport, TAPIZ_DECK_ACCEPT } from "../../../../shared/hooks/useArchiveImport";
import { deckService } from "@tapizlabs/sdk/decks";
import type { InlineImageLibraryItemDto } from "@tapizlabs/sdk/contracts";
import { deckTreeKey } from "../../hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useTapizFullscreen } from "../../../../shared/hooks/useTapizFullscreen";
import { useSlidesWorkspacePanels } from "../editor/useSlidesWorkspacePanels";

interface SlidesWorkspaceProps {
  /** Every active subject the assistant teaches; each gets its own tree section. */
  subjects: Subject[];
  createOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
}

/** Must match `.slides-editor-pane.is-leaving`'s animation duration. */
const EDITOR_EXIT_MS = 220;

const NOTES_COLLAPSED_KEY = "tapiz.slides.notesCollapsed";
const OPEN_DECK_KEY = "tapiz.slides.openDeckId";

function restoredDeckId(): number | null {
  const value = sessionStorage.getItem(OPEN_DECK_KEY);
  if (!value) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function SlidesWorkspace({
  subjects,
  createOpen,
  onCreateOpenChange,
}: SlidesWorkspaceProps) {
  const { t } = useTranslation("slides");
  const [deckId, setDeckIdState] = useState<number | null>(restoredDeckId);
  const setDeckId = useCallback((id: number | null) => {
    if (id == null) sessionStorage.removeItem(OPEN_DECK_KEY);
    else sessionStorage.setItem(OPEN_DECK_KEY, String(id));
    setDeckIdState(id);
  }, []);
  // Set while the editor plays its exit transition, so the deck stays mounted
  // for the duration instead of the list snapping back instantly.
  const workspaceRef = useRef<HTMLDivElement>(null);
  const { leavingEditor, setLeavingEditor, presenting, presentationStartIndex, presentationPortalTarget,
    isAboutOpen, setIsAboutOpen, galleryMode, setGalleryMode, creating, setCreating, createTarget,
    setCreateTarget, browserLocation, setBrowserLocation, pendingTemplate, setPendingTemplate,
    beginPresentation, endPresentation } = useSlidesWorkspacePanels(workspaceRef);
  /*
   * Where a new deck will land. Set from the tree (subject header or a folder's "new deck" action)
   * and, for the page header's create button, defaulted to the first subject's root.
   */
  /*
   * Held here rather than inside the browser because the sidebar unmounts while a deck is open.
   * Keeping it at this level is what lets Back return to the folder the deck was opened from.
   */
  const [exitingSlideId, setExitingSlideId] = useState<string | null>(null);
  const deleteTimerRef = useRef<number | null>(null);
  /*
   * Which region the pointer last entered. Keyboard focus usually sits on
   * <body> here (the canvas elements are divs, not focusable controls), so
   * event.target alone cannot tell canvas from sorter for Ctrl+A.
   */
  const lastPointerRegionRef = useRef<"canvas" | "other">("other");
  /*
   * Canvas zoom. `null` = fit-to-container (the default, recomputed on resize);
   * a number is an explicit user zoom factor applied on top of that fit.
   */
  const [zoom, setZoom] = useState<number | null>(null);
  const canvasRegionRef = useRef<HTMLDivElement>(null);
  const [findOpen, setFindOpen] = useState(false);
  /* Speaker-notes pane. Collapsed by default so the canvas keeps its full height for anyone who
     never writes notes; the choice is remembered across decks and sessions. */
  const [notesCollapsed, setNotesCollapsed] = useState(
    () => localStorage.getItem(NOTES_COLLAPSED_KEY) !== "false",
  );
  useEffect(() => {
    localStorage.setItem(NOTES_COLLAPSED_KEY, String(notesCollapsed));
  }, [notesCollapsed]);
  /* Fullscreen editing is distinct from presenting; only the editor workspace
     enters the browser top layer here. */
  const {
    isFullscreen: editorFullscreen,
    transitionClassName: fullscreenTransitionClass,
    toggle: toggleEditorFullscreen,
  } = useTapizFullscreen(workspaceRef);
  /* Mirrors read by the native wheel listener, which is registered once and so
     cannot close over the current render's values. */
  const zoomRef = useRef<number | null>(null);
  const goToSlideRef = useRef<(delta: number) => void>(() => {});

  const { data: deck } = useDeck(deckId);
  const wm = useDecksWorkspaceManager(subjects, {
    onDeckCreated: setDeckId,
    onDeckDeleted: (id) => {
      if (id === deckId) setDeckId(null);
    },
  });
  /*
   * Subject of the deck currently open, resolved from the loaded trees. The lock toggle invalidates
   * that subject's tree, so the list badge stays in step with the editor.
   */
  const activeSubjectId = deck?.subjectId ?? (deckId != null ? wm.subjectIdOfDeck(deckId) : null);
  const { setLocked, isPending: lockPending } = useDeckLock(deckId, activeSubjectId);
  const { exportPdf, isExporting: isExportingPdf, exportArchive, isExportingArchive } = useDeckPdfExport(deckId, deck?.title ?? "");

  // Only the owner may lock or unlock; an edit share sees the state but gets no control.
  const isOwner = deck?.permission === "owner";

  const [unlockConfirmOpen, setUnlockConfirmOpen] = useState(false);

  /*
   * Where a create started from the page header (or the start card) lands: the tree's own buttons
   * name a subject and folder, everything else falls back to the first subject's root. Resolved at
   * submit time rather than stored, so `createOpen` toggling from the page needs no effect to sync.
   */
  const resolvedCreateTarget = createTarget
    ?? (subjects[0] ? { subjectId: subjects[0].id, folderId: null } : null);

  const startCreate = useCallback(() => {
    setCreateTarget(null);
    onCreateOpenChange(true);
  }, [onCreateOpenChange, setCreateTarget]);

  const editor = useDeckEditorManager(deck ?? null);

  const { user } = useAuth();
  const presenceMembers = useDeckPresence(deckId, {
    name: [user?.firstName, user?.lastName].filter(Boolean).join(" "),
    assistantId: user?.sub ?? null,
    editing: editor.canEdit && editor.leaseState === "held",
  });

  const { showToast } = useToast();
  const qcDecks = useQueryClient();
  const importSubjectIdRef = useRef<number | null>(null);
  const [importSubjectOpen, setImportSubjectOpen] = useState(false);

  /*
   * The empty presentation state has no subject context. Ask where the portable file belongs rather
   * than silently filing every import into `subjects[0]`; with exactly one subject there is nothing
   * useful to ask, so the OS picker opens directly.
   */
  const importer = useArchiveImport({
    upload: async (file) => {
      const subjectId = importSubjectIdRef.current;
      if (subjectId == null) throw new Error("no subject");
      return (await deckService.importArchive(file, subjectId)).data;
    },
    onImported: (created) => {
      importSubjectIdRef.current = null;
      // The tree is cached per subject, so it must be refetched or the new deck stays invisible.
      void qcDecks.invalidateQueries({ queryKey: deckTreeKey(created.subjectId) });
      setDeckId(created.id);
      showToast(t("actions.importSucceeded"), true);
    },
    onError: () => {
      importSubjectIdRef.current = null;
      showToast(t("actions.importFailed"), false);
    },
  });

  const requestImport = () => {
    const onlySubject = subjects.length === 1 ? subjects[0] : undefined;
    if (onlySubject) {
      importSubjectIdRef.current = onlySubject.id;
      importer.pick();
      return;
    }
    setImportSubjectOpen(true);
  };

  const deckImages = useDeckImages(deckId, deck?.slides);
  const resolveDeckImageUrl = useDeckImageResolver(deckImages);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageLibraryOpen, setImageLibraryOpen] = useState(false);

  const loadImageLibrary = useCallback(
    (subjectId: number) => deckService.listImageLibrary(subjectId).then((response) => response.data),
    [],
  );
  const deleteImageLibraryItem = useCallback(
    (subjectId: number, fileId: string) => deckService.deleteLibraryImage(subjectId, fileId).then(() => undefined),
    [],
  );

  const onAddImage = useCallback(() => {
    if (!editor.canEdit) return;
    setImageLibraryOpen(true);
  }, [editor.canEdit]);

  const onImageSelected = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Cleared straight away so re-picking the same file still fires a change event.
    e.target.value = "";
    if (!file) return;

    const problem = deckImages.validate(file);
    if (problem) {
      showToast(problem === "size" ? t("image.tooLarge") : t("image.wrongType"), false);
      return;
    }

    setUploadingImage(true);
    try {
      const { fileId, width, height } = await deckImages.uploadImage(file);
      editor.addImage(fileId, { width, height });
      setImageLibraryOpen(false);
    } catch {
      showToast(t("image.uploadFailed"), false);
    } finally {
      setUploadingImage(false);
    }
  }, [deckImages, editor, showToast, t]);

  const onLibraryImageInsert = useCallback((item: InlineImageLibraryItemDto) => {
    if (!editor.canEdit) return;
    deckImages.ensureResolved([item.fileId]);
    editor.addImage(item.fileId);
    setImageLibraryOpen(false);
  }, [deckImages, editor]);

  const {
    activeIndex,
    canEdit,
    flush,
    clearSelection,
    copySelectedElements,
    cutSelectedElements,
    pasteElements,
    selectedIds,
    copySlide,
    cutSlide,
    deleteSlide,
    duplicateSlide,
    pasteSlide,
    redo,
    selectAllElements,
    selectAllSlides,
    selectedId,
    selectedSlideIds,
    deleteSelectedSlides,
    hasElementClipboard,
    slideClipboard,
    slides,
    undo,
  } = editor;

  const deleteSlideAnimated = useCallback((index: number) => {
    if (slides.length <= 1 || exitingSlideId) return;
    const target = slides[index];
    if (!target) return;
    setExitingSlideId(target.id);
    deleteTimerRef.current = window.setTimeout(() => {
      deleteSlide(index);
      setExitingSlideId(null);
      deleteTimerRef.current = null;
    }, 180);
  }, [deleteSlide, exitingSlideId, slides]);

  useEffect(() => () => {
    if (deleteTimerRef.current !== null) window.clearTimeout(deleteTimerRef.current);
  }, []);

  useEffect(() => {
    zoomRef.current = zoom;
    goToSlideRef.current = (delta: number) => {
      clearSelection();
      editor.setActiveIndex(Math.max(0, Math.min(editor.activeIndex + delta, editor.slides.length - 1)));
    };
  });

  /*
   * Wheel handling is a native non-passive listener, not React's onWheel:
   * React attaches wheel passively, so preventDefault() there is ignored and
   * the page scrolls behind the deck. Ctrl/Cmd+wheel zooms; a plain wheel
   * steps slides. Either way the page itself never moves while over the deck.
   */
  useEffect(() => {
    const el = canvasRegionRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        setZoom((current) => {
          const base = current ?? 1;
          const nextZoom = event.deltaY < 0 ? base * 1.1 : base / 1.1;
          return Math.min(3, Math.max(0.25, nextZoom));
        });
        return;
      }
      // While zoomed in the wheel pans the slide instead of changing it.
      if (zoomRef.current !== null && zoomRef.current > 1) {
        const scroller = el.querySelector(".slides-canvas-scroll");
        if (scroller) {
          scroller.scrollTop += event.deltaY;
          scroller.scrollLeft += event.deltaX;
          return;
        }
      }
      if (event.deltaY > 0) goToSlideRef.current(1);
      else if (event.deltaY < 0) goToSlideRef.current(-1);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // Depends on `deck`: the canvas region only renders once a deck is open, so
    // with an empty dep array this ran while the ref was still null and never
    // re-attached. `presenting` re-binds after the player unmounts it.
  }, [deck, presenting]);

  useSlidesWorkspaceShortcuts({
    hasDeck: Boolean(deck),
    canEdit,
    presenting,
    createOpen,
    galleryOpen: galleryMode !== null,
    activeIndex,
    selectedElementCount: selectedIds.length,
    selectedSlideCount: selectedSlideIds.length,
    hasSelectedElement: Boolean(selectedId),
    hasElementClipboard,
    hasSlideClipboard: Boolean(slideClipboard),
    slidesLength: slides.length,
    lastPointerRegionRef,
    undo,
    redo,
    setFindOpen,
    duplicateSlide,
    flush,
    selectAllElements,
    selectAllSlides,
    copySelectedElements,
    copySlide,
    cutSelectedElements,
    cutSlide,
    pasteElements,
    pasteSlide,
    deleteSelectedSlides,
    deleteSlideAnimated,
    clearSelection,
  });

  useEffect(() => {
    if (!pendingTemplate || !deck || deck.id !== pendingTemplate.deckId || !editor.canEdit) return;
    editor.applyTemplate(pendingTemplate.templateId, true);
    setPendingTemplate(null);
    void editor.flush();
  }, [deck, editor, pendingTemplate, setPendingTemplate]);

  return (
    <DeckImageProvider value={resolveDeckImageUrl}>
    <div
      ref={workspaceRef}
      className={`${fullscreenTransitionClass} slides-workspace relative flex min-h-0 w-full flex-none overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg${
        editorFullscreen ? " is-fullscreen" : ""
      }`}
    >
      {!deck ? (
        <DeckSidebar
          sections={wm.sections}
          wm={wm}
          isLoading={wm.isLoading}
          activeDeckId={deckId}
          onSelectDeck={setDeckId}
          onRequestCreate={(nextSubjectId, folderId) => {
            setCreateTarget({ subjectId: nextSubjectId, folderId });
            onCreateOpenChange(true);
          }}
          location={browserLocation}
          onNavigate={setBrowserLocation}
        />
      ) : null}

      {wm.shareTarget ? (
        <DeckShareDialog
          // Remounts per deck, so share state never leaks between decks.
          key={wm.shareTarget.id}
          open
          deckId={wm.shareTarget.id}
          deckTitle={wm.shareTarget.title}
          subjectId={wm.shareTarget.subjectId}
          ownerAssistantId={wm.shareTarget.ownerAssistantId}
          onClose={() => wm.setShareTarget(null)}
          onShare={wm.submitShare}
          onUnshare={wm.submitUnshare}
        />
      ) : null}

      {!deck ? (
        <div className="slides-empty-pane contents">
          <DecksEmptyState
            templates={DECK_TEMPLATES}
            importing={importer.importing}
            onCreate={startCreate}
            onImport={requestImport}
          />
          <input {...importer.inputProps} accept={TAPIZ_DECK_ACCEPT} />
        </div>
      ) : (
        <div className={`slides-editor-pane flex min-w-0 flex-1 flex-col${leavingEditor ? " is-leaving" : ""}`}>
          <DeckPrintLayer slides={slides} />
          <SlideToolbar
            deckTitle={deck.title}
            slide={editor.activeSlide}
            editable={editor.canEdit}
            viewOnly={deck.permission === "view"}
            saveStatus={editor.saveStatus}
            selected={editor.selectedElement}
            selectedElements={editor.selectedElements}
            presence={<PresenceBar members={presenceMembers} namespace="slides" />}
            onBack={() => {
              void editor.flush();
              setLeavingEditor(true);
              window.setTimeout(() => {
                setDeckId(null);
                setLeavingEditor(false);
              }, EDITOR_EXIT_MS);
            }}
            onAddText={() => editor.addText()}
            onAddShape={editor.addShape}
            onAddLine={editor.addLine}
            onAddImage={onAddImage}
            onAddTable={editor.addTable}
            imageUploading={uploadingImage}
            onDeleteElement={() => editor.selectedId && editor.deleteElement(editor.selectedId)}
            onDuplicateElement={() => editor.selectedId && editor.duplicateElement(editor.selectedId)}
            onReorder={(dir) => editor.selectedId && editor.reorderElement(editor.selectedId, dir)}
            onAlignElements={editor.alignSelectedElements}
            onDistributeElements={editor.distributeSelectedElements}
            onUpdateElement={editor.updateElement}
            onSlideBackground={editor.setSlideBackground}
            onAllSlideBackgrounds={editor.setAllSlideBackgrounds}
            onOpenTemplates={() => setGalleryMode("apply")}
            activeThemeId={editor.draft.deckConfig.themeId}
            onApplyTheme={(templateId) => editor.applyTemplate(templateId, false)}
            onPresentFromBeginning={() => beginPresentation(0)}
            onPresentFromCurrent={() => beginPresentation(editor.activeIndex)}
            onExportPdf={() => { void exportPdf(); }}
            exportingPdf={isExportingPdf}
            onExportArchive={() => { void exportArchive(); }}
            exportingArchive={isExportingArchive}
            editorFullscreen={editorFullscreen}
            onToggleEditorFullscreen={toggleEditorFullscreen}
            locked={editor.isLocked}
            lockPending={lockPending}
            /* Locking is immediate; unlocking asks first, since it reopens a deck
               the owner deliberately froze. */
            onToggleLock={isOwner
              ? () => {
                if (editor.isLocked) setUnlockConfirmOpen(true);
                else void editor.flush().then(() => setLocked(true));
              }
              : undefined}
            onOpenAbout={() => setIsAboutOpen(true)}
            canUndo={editor.canUndo}
            canRedo={editor.canRedo}
            onUndo={editor.undo}
            onRedo={editor.redo}
            onSave={() => { void flush(); }}
          />

          {findOpen ? (
            <DeckFindPanel
              slides={editor.slides}
              editable={editor.canEdit}
              onClose={() => setFindOpen(false)}
              onGoToMatch={(match: DeckMatch) => {
                editor.setActiveIndex(match.slideIndex);
                editor.setSelectedId(match.elementId);
              }}
              onReplaceIn={(match, nextText) => {
                editor.setElementText(match.slideIndex, match.elementId, nextText, match.cellIndex);
              }}
            />
          ) : null}

          <div className="slides-editor-body flex min-h-0 flex-1">
            <SlideSorter
              slides={editor.slides}
              activeIndex={editor.activeIndex}
              selectedSlideIds={editor.selectedSlideIds}
              onToggleSelect={editor.toggleSelectedSlideId}
              editable={editor.canEdit}
              cutSlideId={editor.slideClipboard?.mode === "cut"
                && editor.slideClipboard.sourceDeckId === deck.id
                ? editor.slideClipboard.sourceSlideId
                : null}
              exitingSlideId={exitingSlideId}
              canPaste={Boolean(editor.slideClipboard && (
                editor.slideClipboard.mode === "copy"
                || editor.slideClipboard.sourceDeckId === deck.id
              ))}
              onSelect={(index) => {
                // A plain click replaces any multi-selection with just this slide.
                clearSelection();
                editor.setActiveIndex(index);
              }}
              onAdd={editor.addSlide}
              onDelete={deleteSlideAnimated}
              onMove={editor.moveSlide}
              onDuplicate={editor.duplicateSlide}
              onCopy={editor.copySlide}
              onCut={editor.cutSlide}
              onPaste={editor.pasteSlide}
            />

            <div
              // Ctrl+A resolves its target from this marker: inside it selects
              // the slide's elements, outside it selects every slide.
              data-slide-canvas-region=""
              ref={canvasRegionRef}
              onPointerEnter={() => { lastPointerRegionRef.current = "canvas"; }}
              onPointerLeave={() => { lastPointerRegionRef.current = "other"; }}
              className="slides-canvas-region relative flex min-w-0 flex-1 flex-col bg-ink-400/45"
              style={{
                backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--color-txt-4) 22%, transparent) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            >
              {/* min-h-0 lets this shrink so the zoom bar below is never pushed
                  off; the old fixed padding clipped the slide's bottom edge. */}
              <div className="relative min-h-0 flex-1 px-6 pt-6 pb-3">
                <SlideCanvas
                  slide={editor.activeSlide}
                  selectedId={editor.selectedId}
                  selectedIds={editor.selectedIds}
                  editable={editor.canEdit}
                  zoom={zoom}
                  onSelect={editor.setSelectedId}
                  onToggleSelect={editor.toggleSelectedId}
                  onSelectMany={editor.selectManyIds}
                  onChange={editor.updateElement}
                  onChangeTableCell={editor.setTableCellText}
                  onCommit={() => { void editor.flush(); }}
                  onGestureStart={editor.beginGesture}
                  onGestureEnd={editor.endGesture}
                  onDeleteElement={editor.deleteElement}
                  onDuplicateElement={editor.duplicateElement}
                  onReorderElement={editor.reorderElement}
                />
              </div>

              <div className="slides-zoom-bar">
                <button
                  type="button"
                  title={t("toolbar.zoomOut")}
                  aria-label={t("toolbar.zoomOut")}
                  onClick={() => setZoom((current) => Math.max(0.25, (current ?? 1) / 1.1))}
                >
                  <Icon.Minus size={15} />
                </button>
                <button
                  type="button"
                  className="slides-zoom-value"
                  title={t("toolbar.zoomReset")}
                  onClick={() => setZoom(null)}
                >
                  {zoom === null ? t("toolbar.zoomFit") : `${Math.round(zoom * 100)}%`}
                </button>
                <button
                  type="button"
                  title={t("toolbar.zoomIn")}
                  aria-label={t("toolbar.zoomIn")}
                  onClick={() => setZoom((current) => Math.min(3, (current ?? 1) * 1.1))}
                >
                  <Icon.Plus size={15} />
                </button>
              </div>

              <SlideNotesPane
                notes={editor.activeSlide?.notes}
                slideId={editor.activeSlide?.id ?? null}
                editable={editor.canEdit}
                onChange={editor.setSlideNotes}
                collapsed={notesCollapsed}
                onToggleCollapsed={() => setNotesCollapsed((value) => !value)}
              />
            </div>

          </div>
        </div>
      )}

      <ArchiveImportSubjectDialog
        open={importSubjectOpen}
        subjects={subjects}
        title={t("actions.importArchive")}
        subjectLabel={t("gallery.deckSubject")}
        confirmLabel={t("actions.importArchive")}
        cancelLabel={t("folders.cancel")}
        onClose={() => setImportSubjectOpen(false)}
        onConfirm={(subjectId) => {
          importSubjectIdRef.current = subjectId;
          setImportSubjectOpen(false);
          importer.pick();
        }}
      />

      {deck ? (
        <InlineImageLibraryPanel
          isOpen={imageLibraryOpen}
          subjectId={deck.subjectId}
          uploading={uploadingImage}
          canEdit={editor.canEdit}
          loadItems={loadImageLibrary}
          deleteItem={deleteImageLibraryItem}
          urlFor={deckImages.urlFor}
          ensureResolved={deckImages.ensureResolved}
          onUpload={() => imageInputRef.current?.click()}
          onInsert={onLibraryImageInsert}
          onClose={() => setImageLibraryOpen(false)}
        />
      ) : null}

      {presenting ? (
        <PresentationMode
          title={deck?.title ?? ""}
          slides={editor.slides}
          startIndex={presentationStartIndex}
          onExit={() => {
            endPresentation();
          }}
          portalTarget={presentationPortalTarget}
        />
      ) : null}

      <SidePanel
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        title={t("about.panelTitle")}
        subtitle={t("about.panelSubtitle")}
        icon={<Icon.Info size={19} />}
        closeLabel={t("about.close")}
      >
        <DecksHelpPanel />
      </SidePanel>

      <TemplateGallery
        open={createOpen || galleryMode !== null}
        mode={createOpen ? "create" : galleryMode ?? "create"}
        busy={creating}
        onClose={() => {
          if (!creating) {
            onCreateOpenChange(false);
            setCreateTarget(null);
            setGalleryMode(null);
          }
        }}
        onCreate={async (title, templateId, subjectId) => {
          setCreating(true);
          try {
            /* A folder only exists within its own subject, so picking a different subject in the
               dialog drops the folder and files the deck at that subject's root. */
            const folderId = resolvedCreateTarget?.subjectId === subjectId
              ? resolvedCreateTarget.folderId
              : null;
            const created = await wm.createDeck(subjectId, folderId, title);
            setPendingTemplate({ deckId: created.id, templateId });
            setDeckId(created.id);
            onCreateOpenChange(false);
            setCreateTarget(null);
            setGalleryMode(null);
          } finally {
            setCreating(false);
          }
        }}
        subjects={subjects}
        defaultSubjectId={resolvedCreateTarget?.subjectId ?? null}
        onApply={(templateId, replaceSlides) => {
          if (
            replaceSlides
            && !window.confirm(t("workspace.replaceConfirm", {
              count: getTemplateSlideCount(templateId),
            }))
          ) return;
          editor.applyTemplate(templateId, replaceSlides);
          setGalleryMode(null);
          void editor.flush();
        }}
      />

      {unlockConfirmOpen ? (
        <ConfirmDialog
          title={t("lock.unlockTitle")}
          description={t("lock.unlockDescription")}
          confirmLabel={t("lock.unlockAction")}
          icon={<Icon.Unlock size={16} />}
          loading={lockPending}
          onConfirm={() => {
            void setLocked(false).then(() => setUnlockConfirmOpen(false));
          }}
          onCancel={() => {
            if (!lockPending) setUnlockConfirmOpen(false);
          }}
        />
      ) : null}

      {wm.deckDeleteTarget ? (
        <ConfirmDialog
          title={t("list.deleteTitle")}
          description={t("list.deleteDescription", { title: wm.deckDeleteTarget.title })}
          confirmLabel={t("list.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={wm.deletingDeckId === wm.deckDeleteTarget.id}
          onConfirm={() => { void wm.confirmDeleteDeck(); }}
          onCancel={() => {
            if (wm.deletingDeckId === null) wm.setDeckDeleteTarget(null);
          }}
        />
      ) : null}

      {wm.folderDeleteTarget ? (
        <ConfirmDialog
          title={t("folders.deleteTitle")}
          description={t("folders.deleteDescription", { name: wm.folderDeleteTarget.name })}
          confirmLabel={t("folders.delete")}
          cancelLabel={t("folders.cancel")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={wm.dialogBusy}
          onConfirm={() => { void wm.confirmDeleteFolder(); }}
          onCancel={() => {
            if (!wm.dialogBusy) wm.setFolderDeleteTarget(null);
          }}
        />
      ) : null}

      <DeckFolderNameDialog
        state={wm.nameDialog}
        busy={wm.dialogBusy}
        onCancel={wm.closeNameDialog}
        onSubmit={(value) => { void wm.submitNameDialog(value); }}
      />

      {/* Hidden picker driven by the media library's upload button. */}
      <input
        ref={imageInputRef}
        type="file"
        accept={INLINE_IMAGE_ACCEPT}
        className="hidden"
        onChange={(e) => { void onImageSelected(e); }}
      />
    </div>
    </DeckImageProvider>
  );
}
