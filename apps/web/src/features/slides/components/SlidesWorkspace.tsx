import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog, InfoBanner, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useDeck, useDeckTree, useDeckTreeMutations } from "../hooks";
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

export function SlidesWorkspace({
  subjectId,
  createOpen,
  onCreateOpenChange,
}: SlidesWorkspaceProps) {
  const { t } = useTranslation("slides");
  const [deckId, setDeckId] = useState<number | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [presentationStartIndex, setPresentationStartIndex] = useState(0);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [galleryMode, setGalleryMode] = useState<"create" | "apply" | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null);
  const [deletingDeckId, setDeletingDeckId] = useState<number | null>(null);
  const [exitingSlideId, setExitingSlideId] = useState<string | null>(null);
  const deleteTimerRef = useRef<number | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<{
    deckId: number;
    templateId: string;
  } | null>(null);

  const { data: tree, isLoading } = useDeckTree(subjectId);
  const { data: deck } = useDeck(deckId);
  const { createDeck, deleteDeck, duplicateDeck } = useDeckTreeMutations(subjectId);

  const editor = useDeckEditorManager(deck ?? null);
  const {
    activeIndex,
    canEdit,
    copySlide,
    cutSlide,
    deleteSlide,
    duplicateSlide,
    pasteSlide,
    redo,
    selectedId,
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

      if (isTextEditing) return;

      if (modifier && key === "c") {
        event.preventDefault();
        copySlide(activeIndex);
      } else if (modifier && key === "x") {
        event.preventDefault();
        cutSlide(activeIndex);
      } else if (modifier && key === "v" && slideClipboard) {
        event.preventDefault();
        pasteSlide(activeIndex);
      } else if (
        (event.key === "Delete" || event.key === "Backspace")
        && !selectedId
      ) {
        event.preventDefault();
        if (slides.length > 1) deleteSlideAnimated(activeIndex);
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
    selectedId,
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

  const leaseNotice =
    editor.leaseState === "denied" ? t("lease.denied")
    : editor.leaseState === "lost" ? t("lease.lost")
    : deck && deck.permission === "view" ? t("lease.readOnly")
    : null;

  return (
    <div className="slides-workspace relative flex min-h-0 w-full flex-none overflow-hidden rounded-2xl border border-border/70 bg-ink-100 shadow-lg">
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
        <div className="flex min-w-0 flex-1 flex-col">
          <SlideToolbar
            deckTitle={deck.title}
            slide={editor.activeSlide}
            editable={editor.canEdit}
            saveStatus={editor.saveStatus}
            selected={editor.selectedElement}
            onBack={() => {
              void editor.flush();
              setDeckId(null);
            }}
            onAddText={() => editor.addText()}
            onAddShape={editor.addShape}
            onAddLine={editor.addLine}
            onDeleteElement={() => editor.selectedId && editor.deleteElement(editor.selectedId)}
            onDuplicateElement={() => editor.selectedId && editor.duplicateElement(editor.selectedId)}
            onReorder={(dir) => editor.selectedId && editor.reorderElement(editor.selectedId, dir)}
            onUpdateElement={editor.updateElement}
            onSlideBackground={editor.setSlideBackground}
            onOpenTemplates={() => setGalleryMode("apply")}
            activeThemeId={editor.draft.deckConfig.themeId}
            onApplyTheme={(templateId) => editor.applyTemplate(templateId, false)}
            onPresentFromBeginning={() => beginPresentation(0)}
            onPresentFromCurrent={() => beginPresentation(editor.activeIndex)}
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
              editable={editor.canEdit}
              cutSlideId={editor.slideClipboard?.mode === "cut"
                ? editor.slideClipboard.sourceSlideId
                : null}
              exitingSlideId={exitingSlideId}
              canPaste={editor.slideClipboard !== null}
              onSelect={editor.setActiveIndex}
              onAdd={editor.addSlide}
              onDelete={deleteSlideAnimated}
              onMove={editor.moveSlide}
              onDuplicate={editor.duplicateSlide}
              onCopy={editor.copySlide}
              onCut={editor.cutSlide}
              onPaste={editor.pasteSlide}
            />

            <div
              className="relative min-w-0 flex-1 bg-ink-400/45 p-6"
              style={{
                backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--color-txt-4) 22%, transparent) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            >
              <SlideCanvas
                slide={editor.activeSlide}
                selectedId={editor.selectedId}
                editable={editor.canEdit}
                onSelect={editor.setSelectedId}
                onChange={editor.updateElement}
                onCommit={() => { void editor.flush(); }}
              />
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
