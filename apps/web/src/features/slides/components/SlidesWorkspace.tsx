import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog, InfoBanner, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useDeck, useDeckLock, useDeckPdfExport, useDeckTree, useDeckTreeMutations } from "../hooks";
import { DeckList } from "./DeckList";
import { SlideSorter } from "./SlideSorter";
import { SlideToolbar } from "./SlideToolbar";
import { PresentationMode } from "./PresentationMode";
import { SlideCanvas } from "./canvas/SlideCanvas";
import { useDeckEditorManager } from "./useDeckEditorManager";
import { TemplateGallery } from "./TemplateGallery";
import { DECK_TEMPLATES, getTemplateSlideCount } from "../templates/deckTemplates";
import { DecksHelpPanel } from "./DecksHelpPanel";

interface SlidesWorkspaceProps {
  subjectId: number | null;
  createOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
}

/** Must match `.slides-editor-pane.is-leaving`'s animation duration. */
const EDITOR_EXIT_MS = 220;

export function SlidesWorkspace({
  subjectId,
  createOpen,
  onCreateOpenChange,
}: SlidesWorkspaceProps) {
  const { t } = useTranslation("slides");
  const [deckId, setDeckId] = useState<number | null>(null);
  // Set while the editor plays its exit transition, so the deck stays mounted
  // for the duration instead of the list snapping back instantly.
  const [leavingEditor, setLeavingEditor] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [presentationStartIndex, setPresentationStartIndex] = useState(0);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [galleryMode, setGalleryMode] = useState<"create" | "apply" | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null);
  const [deletingDeckId, setDeletingDeckId] = useState<number | null>(null);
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
  /* Fullscreen *editing*: the whole workspace (ribbon + filmstrip + canvas)
     goes fullscreen, unlike presenting, which shows only the slide. */
  const [editorFullscreen, setEditorFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  /* Mirrors read by the native wheel listener, which is registered once and so
     cannot close over the current render's values. */
  const zoomRef = useRef<number | null>(null);
  const goToSlideRef = useRef<(delta: number) => void>(() => {});
  const [pendingTemplate, setPendingTemplate] = useState<{
    deckId: number;
    templateId: string;
  } | null>(null);

  const { data: tree, isLoading } = useDeckTree(subjectId);
  const { data: deck } = useDeck(deckId);
  const { createDeck, deleteDeck, duplicateDeck } = useDeckTreeMutations(subjectId);
  const { setLocked, isPending: lockPending } = useDeckLock(deckId, subjectId);
  const { exportPdf, isExporting: isExportingPdf } = useDeckPdfExport(deckId, deck?.title ?? "");
  // Only the owner may lock or unlock; an edit share sees the state but gets no control.
  const isOwner = deck?.permission === "owner";
  const [unlockConfirmOpen, setUnlockConfirmOpen] = useState(false);

  const editor = useDeckEditorManager(deck ?? null);
  const {
    activeIndex,
    canEdit,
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

  const toggleEditorFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    void workspaceRef.current?.requestFullscreen().catch(() => {});
  }, []);

  /*
   * Track the real fullscreen state rather than assuming the toggle worked:
   * Esc and the browser's own UI can exit without going through the button.
   * `presenting` is excluded because the player owns fullscreen in that mode.
   */
  useEffect(() => {
    const sync = () => {
      const el = workspaceRef.current;
      setEditorFullscreen(Boolean(el && document.fullscreenElement === el));
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const beginPresentation = useCallback((index: number) => {
    setPresentationStartIndex(index);
    setPresenting(true);
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (
      !deck
      || !canEdit
      || presenting
      || createOpen
      || galleryMode !== null
    ) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTextEditing = target?.isContentEditable
        || target?.tagName === "INPUT"
        || target?.tagName === "TEXTAREA"
        || target?.tagName === "SELECT";
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (modifier && key === "z") {
        event.preventDefault();
        if (!isTextEditing) {
          if (event.shiftKey) redo();
          else undo();
        }
        return;
      }

      if (modifier && key === "y") {
        event.preventDefault();
        if (!isTextEditing) redo();
        return;
      }

      if (modifier && key === "d") {
        event.preventDefault();
        if (!isTextEditing) duplicateSlide(activeIndex);
        return;
      }

      /*
       * Ctrl+A never falls through to the browser's "select all text" here.
       * While editing text it stays native (select all text in that box);
       * otherwise it selects the slide's elements when the canvas is the
       * active region, and every slide when it is not.
       */
      const inCanvas = target?.closest("[data-slide-canvas-region]") !== null
        || lastPointerRegionRef.current === "canvas";

      if (modifier && key === "a") {
        if (isTextEditing) return;
        event.preventDefault();
        if (inCanvas) selectAllElements();
        else selectAllSlides();
        return;
      }

      if (isTextEditing) return;

      // With elements selected, clipboard keys act on the elements; otherwise
      // they act on the slide. Element copy/paste spans decks.
      const elementsSelected = selectedIds.length > 0;

      if (modifier && key === "c") {
        event.preventDefault();
        if (elementsSelected) copySelectedElements();
        else copySlide(activeIndex);
      } else if (modifier && key === "x") {
        event.preventDefault();
        if (elementsSelected) cutSelectedElements();
        else cutSlide(activeIndex);
      } else if (modifier && key === "v") {
        event.preventDefault();
        // Prefer pasting elements when the canvas has focus, so a copied element
        // doesn't get shadowed by a slide sitting in the slide clipboard.
        if (inCanvas || !slideClipboard) pasteElements();
        else pasteSlide(activeIndex);
      } else if (
        (event.key === "Delete" || event.key === "Backspace")
        && !selectedId
      ) {
        event.preventDefault();
        // A multi-slide selection wins over the "delete the active slide" path;
        // element deletion is handled inside the editor manager.
        if (selectedSlideIds.length > 1) deleteSelectedSlides();
        else if (slides.length > 1) deleteSlideAnimated(activeIndex);
      } else if (event.key === "Escape") {
        clearSelection();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    createOpen,
    activeIndex,
    canEdit,
    copySlide,
    cutSlide,
    deck,
    deleteSlideAnimated,
    duplicateSlide,
    galleryMode,
    pasteSlide,
    presenting,
    redo,
    clearSelection,
    copySelectedElements,
    cutSelectedElements,
    pasteElements,
    selectedIds,
    deleteSelectedSlides,
    selectAllElements,
    selectAllSlides,
    selectedId,
    selectedSlideIds,
    slideClipboard,
    slides.length,
    undo,
  ]);

  useEffect(() => {
    if (!pendingTemplate || !deck || deck.id !== pendingTemplate.deckId || !editor.canEdit) return;
    editor.applyTemplate(pendingTemplate.templateId, true);
    setPendingTemplate(null); // eslint-disable-line react-hooks/set-state-in-effect
    void editor.flush();
  }, [deck, editor, pendingTemplate]);

  /*
   * A locked deck is already announced by the toolbar's lock badge, which doubles as the
   * owner's unlock control, so it deliberately renders no banner: three separate notices for
   * one state was noise. Lease states keep theirs, because nothing else in the UI explains
   * why an editable deck suddenly went read-only.
   */
  const leaseNotice =
    editor.isLocked ? null
    : editor.leaseState === "denied" ? t("lease.denied")
    : editor.leaseState === "lost" ? t("lease.lost")
    : deck && deck.permission === "view" ? t("lease.readOnly")
    : null;

  return (
    <div
      ref={workspaceRef}
      className={`slides-workspace relative flex min-h-0 w-full flex-none overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg${
        editorFullscreen ? " is-fullscreen" : ""
      }`}
    >
      {!deck ? (
        <div className="flex min-h-0 flex-col">
          <DeckList
            tree={tree}
            isLoading={isLoading}
            activeDeckId={deckId}
            deletingDeckId={deletingDeckId}
            onCreate={() => onCreateOpenChange(true)}
            onSelect={setDeckId}
            onDelete={async (id) => {
              const allDecks = [...(tree?.mine.decks ?? []), ...(tree?.shared.decks ?? [])];
              const target = allDecks.find((item) => item.id === id);
              setDeleteTarget({ id, title: target?.title ?? t("list.untitled") });
            }}
            onDuplicate={async (id) => { await duplicateDeck(id); }}
          />
        </div>
      ) : null}

      {!deck ? (
        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-ink-100 p-8">
          <div className="relative w-full max-w-3xl rounded-3xl border border-border/70 bg-ink-200/72 p-8 text-center shadow-xl">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-300/10 text-primary-300">
              <Icon.Presentation size={25} />
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-txt-1">{t("workspace.startTitle")}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-txt-3">
              {t("workspace.noDeckSelected")}
            </p>
            <button
              type="button"
              onClick={() => onCreateOpenChange(true)}
              className="btn-primary mx-auto mt-5 flex h-11 items-center gap-2 px-5 text-sm"
            >
              <Icon.Plus size={16} />
              {t("workspace.create")}
            </button>

            <div className="mt-8 grid grid-cols-3 gap-3 text-left">
              {DECK_TEMPLATES.slice(0, 3).map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setGalleryMode("create")}
                  className="rounded-xl border border-border/60 bg-ink-200/60 p-3 transition hover:-translate-y-0.5 hover:border-border-hi"
                >
                  <span className="flex gap-1.5">
                    {[template.palette.surface, template.palette.soft, template.palette.accent, template.palette.secondary].map((color) => (
                      <span key={color} className="h-4 flex-1 rounded-sm" style={{ background: color }} />
                    ))}
                  </span>
                  <span className="mt-2 block text-xs font-semibold text-txt-1">{template.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={`slides-editor-pane flex min-w-0 flex-1 flex-col${leavingEditor ? " is-leaving" : ""}`}>
          <SlideToolbar
            deckTitle={deck.title}
            slide={editor.activeSlide}
            editable={editor.canEdit}
            saveStatus={editor.saveStatus}
            selected={editor.selectedElement}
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
            onDeleteElement={() => editor.selectedId && editor.deleteElement(editor.selectedId)}
            onDuplicateElement={() => editor.selectedId && editor.duplicateElement(editor.selectedId)}
            onReorder={(dir) => editor.selectedId && editor.reorderElement(editor.selectedId, dir)}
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
          />

          {leaseNotice ? (
            <div className="px-3 pt-2">
              <InfoBanner text={leaseNotice} />
            </div>
          ) : null}

          <div className="flex min-h-0 flex-1">
            <SlideSorter
              slides={editor.slides}
              activeIndex={editor.activeIndex}
              selectedSlideIds={editor.selectedSlideIds}
              onToggleSelect={editor.toggleSelectedSlideId}
              editable={editor.canEdit}
              cutSlideId={editor.slideClipboard?.mode === "cut"
                ? editor.slideClipboard.sourceSlideId
                : null}
              exitingSlideId={exitingSlideId}
              canPaste={editor.slideClipboard !== null}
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
                  onCommit={() => { void editor.flush(); }}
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
            </div>

          </div>
        </div>
      )}

      {presenting ? (
        <PresentationMode
          title={deck?.title ?? ""}
          slides={editor.slides}
          startIndex={presentationStartIndex}
          onExit={() => setPresenting(false)}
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
            setGalleryMode(null);
          }
        }}
        onCreate={async (title, templateId) => {
          if (subjectId == null) return;
          setCreating(true);
          try {
            const created = await createDeck({ title, subjectId });
            setPendingTemplate({ deckId: created.id, templateId });
            setDeckId(created.id);
            onCreateOpenChange(false);
            setGalleryMode(null);
          } finally {
            setCreating(false);
          }
        }}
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

      {deleteTarget ? (
        <ConfirmDialog
          title={t("list.deleteTitle")}
          description={t("list.deleteDescription", { title: deleteTarget.title })}
          confirmLabel={t("list.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deletingDeckId === deleteTarget.id}
          onConfirm={() => {
            if (deletingDeckId !== null) return;
            setDeletingDeckId(deleteTarget.id);
            void deleteDeck(deleteTarget.id)
              .then(() => {
                if (deleteTarget.id === deckId) setDeckId(null);
                setDeleteTarget(null);
              })
              .finally(() => setDeletingDeckId(null));
          }}
          onCancel={() => {
            if (deletingDeckId === null) setDeleteTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
