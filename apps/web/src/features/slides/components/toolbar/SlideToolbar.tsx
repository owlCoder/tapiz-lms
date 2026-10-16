import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type {
  ShapeKind,
  Slide,
  SlideElement,
  TextElement,
} from "../../models";
import type { DeckSaveStatus } from "../../hooks";
import type { ElementAlign } from "../editor/useDeckEditorManager";
import {
  docFromText,
  textFormattingOf,
  textOf,
  type TextFormatting,
} from "../editor/textElementFormat";
import { DECK_TEMPLATES } from "../../templates/deckTemplates";
import { SpacingDialog } from "../dialogs/SpacingDialog";
import {
  SaveIndicator,
  ToolButton,
} from "./slide-toolbar/ToolbarPrimitives";
import { InsertRibbon } from "./slide-toolbar/InsertRibbon";
import { ReviewRibbon } from "./slide-toolbar/ReviewRibbon";
import { AppearanceRibbon } from "./slide-toolbar/AppearanceRibbon";
import { FormatRibbon } from "./slide-toolbar/FormatRibbon";
import { DEFAULT_LINE_HEIGHT, HomeRibbon } from "./slide-toolbar/HomeRibbon";

interface SlideToolbarProps {
  deckTitle: string;
  slide: Slide | null;
  editable: boolean;
  /** Explicit view share. Lease contention and a locked deck are not view permissions. */
  viewOnly: boolean;
  saveStatus: DeckSaveStatus;
  selected: SlideElement | null;
  /**
   * The full selection. Style changes apply to every text element in it, so
   * Ctrl+clicking several blocks and picking a size restyles all of them.
   */
  selectedElements?: SlideElement[];
  /** Live presence cluster, rendered next to the save indicator. */
  presence?: React.ReactNode;
  onBack: () => void;
  onAddText: () => void;
  onAddShape: (shape: ShapeKind) => void;
  onAddLine: (endArrow?: boolean) => void;
  onAddImage: () => void;
  onAddTable: (rows: number, columns: number) => void;
  /** True while an image upload is in flight; disables the insert action. */
  imageUploading?: boolean;
  onDeleteElement: () => void;
  onDuplicateElement: () => void;
  onReorder: (direction: "front" | "back") => void;
  onAlignElements: (edge: ElementAlign) => void;
  onDistributeElements: (axis: "horizontal" | "vertical") => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideElement>) => void;
  onSlideBackground: (color: string) => void;
  onAllSlideBackgrounds: (color: string) => void;
  onOpenTemplates: () => void;
  activeThemeId?: string;
  onApplyTheme: (themeId: string) => void;
  onPresentFromBeginning: () => void;
  onPresentFromCurrent: () => void;
  onExportPdf: () => void;
  exportingPdf: boolean;
  /** Portable .tapizdeck export - slides plus their images, re-importable anywhere. */
  onExportArchive: () => void;
  exportingArchive: boolean;
  /** Fullscreen editing (not the slideshow) — see `onPresentFromCurrent`. */
  editorFullscreen: boolean;
  onToggleEditorFullscreen: () => void;
  /** True while the deck owner has frozen the content. Distinct from `editable`, which also covers shares and the edit lease. */
  locked: boolean;
  /** Set only for the owner; a share never gets a lock control. */
  onToggleLock?: () => void;
  lockPending?: boolean;
  onOpenAbout: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Manual autosave flush, mirroring the Ctrl+S shortcut. */
  onSave: () => void;
}

/*
 * `format` exists to keep every tab on a single non-scrolling row. Appearance
 * used to carry Background + Themes + Position + Transform + Effects, which
 * overflowed the ribbon and hid its trailing groups behind a scrollbar; the
 * element-specific groups moved here. If a tab outgrows the width again, split
 * it the same way rather than making the ribbon scroll.
 */
type RibbonTab = "home" | "insert" | "appearance" | "format" | "review";

export function SlideToolbar({
  deckTitle,
  slide,
  editable,
  viewOnly,
  saveStatus,
  selected,
  selectedElements,
  presence,
  onBack,
  onAddText,
  onAddShape,
  onAddLine,
  onAddImage,
  onAddTable,
  imageUploading,
  onDeleteElement,
  onDuplicateElement,
  onReorder,
  onAlignElements,
  onDistributeElements,
  onUpdateElement,
  onSlideBackground,
  onAllSlideBackgrounds,
  onOpenTemplates,
  activeThemeId,
  onApplyTheme,
  onPresentFromBeginning,
  onPresentFromCurrent,
  onExportPdf,
  exportingPdf,
  onExportArchive,
  exportingArchive,
  editorFullscreen,
  onToggleEditorFullscreen,
  locked,
  onToggleLock,
  lockPending,
  onOpenAbout,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
}: SlideToolbarProps) {
  const { t } = useTranslation("slides");
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");
  const [spacingDialogOpen, setSpacingDialogOpen] = useState(false);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [tableAnchor, setTableAnchor] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const tableAnchorRef = useRef<HTMLDivElement | null>(null);

  // Measured at open time: the picker is portalled to <body>, so it needs viewport coordinates.
  const openTablePicker = () => {
    const rect = tableAnchorRef.current?.getBoundingClientRect();
    if (rect) setTableAnchor({ top: rect.bottom + 4, left: rect.left });
    setTablePickerOpen((open) => !open);
  };
  const textFormatting = selected?.type === "text" ? textFormattingOf(selected) : null;
  /* Two elements leave a single gap, which is already "even"; distributing needs three. */
  const canDistribute = (selectedElements?.length ?? 0) >= 3;
  const slideBackground = slide?.background?.type === "color" ? slide.background.color : "#ffffff";
  const currentThemeId = activeThemeId && DECK_TEMPLATES.some((theme) => theme.id === activeThemeId)
    ? activeThemeId
    : DECK_TEMPLATES[0].id;
  const currentThemeIndex = DECK_TEMPLATES.findIndex((theme) => theme.id === currentThemeId);
  const suggestedThemes = [0, 5, 11, 17].map(
    (offset) => DECK_TEMPLATES[(currentThemeIndex + offset + 1) % DECK_TEMPLATES.length],
  );

  /*
   * Applies a style change to every selected text element, not just the primary
   * one, so Ctrl+clicking a row of blocks and picking a size restyles all of
   * them. Each element's own formatting is the base for the patch — spreading
   * the primary's formatting instead would flatten per-block colour and weight
   * onto the whole selection.
   */
  const updateTextFormatting = (patch: Partial<TextFormatting>) => {
    const targets = (selectedElements?.length ? selectedElements : selected ? [selected] : [])
      .filter((element): element is TextElement => element.type === "text" && !element.locked);
    if (!targets.length) return;
    for (const element of targets) {
      onUpdateElement(element.id, {
        content: docFromText(textOf(element), { ...textFormattingOf(element), ...patch }),
      } as Partial<SlideElement>);
    }
  };

  /*
   * Line height and letter spacing live on the element rather than inside its
   * content doc, so they patch directly — but across the same selection as
   * `updateTextFormatting`, or the spacing menus would silently apply to one
   * block while the size picker next to them applied to all.
   */
  const updateTextSpacing = (patch: Pick<Partial<TextElement>, "lineHeight" | "letterSpacing">) => {
    const targets = (selectedElements?.length ? selectedElements : selected ? [selected] : [])
      .filter((element) => element.type === "text" && !element.locked);
    for (const element of targets) onUpdateElement(element.id, patch as Partial<SlideElement>);
  };

  /** Non-text members of the selection, for the shared colour swatch. */
  const colourTargets = (selectedElements?.length ? selectedElements : selected ? [selected] : [])
    .filter((element) => element.type !== "text" && !element.locked);

  return (
    <div className="relative z-30 shrink-0 border-b border-border/60 bg-ink-100/95 backdrop-blur">
      {/* Fixed height (not min-h): the lock badge and save indicator appear and
          disappear with state, and a content-driven header nudged the whole
          editor down every time. */}
      <div className="slides-editor-topbar flex h-14 items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={onBack}
          title={t("toolbar.back")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-300 hover:text-txt-1"
        >
          <Icon.ChevronLeft size={17} />
        </button>
        <span className="tapiz-icon-tile slides-editor-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <Icon.Presentation size={16} />
        </span>
        <div className="slides-editor-title min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-txt-1">{deckTitle}</span>
            {viewOnly ? (
              <span className="shrink-0 rounded-md border border-border/55 bg-ink-300/55 px-1.5 py-0.5 text-3xs font-semibold text-txt-3">
                {t("access.viewOnly")}
              </span>
            ) : null}
            {/* Single lock affordance for the whole editor: states the deck is frozen and,
                for the owner, is the way to unfreeze it. Non-owners get the same badge as
                a plain, non-interactive marker. */}
            {locked ? (
              onToggleLock ? (
                <button
                  type="button"
                  onClick={onToggleLock}
                  disabled={lockPending}
                  title={t("lock.unlockHint")}
                  aria-label={t("lock.unlockAction")}
                  className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-1.5 text-txt-1 transition-colors hover:bg-(--tapiz-selected-soft) disabled:opacity-60"
                >
                  {lockPending
                    ? <Icon.RefreshCw size={13} className="animate-spin" />
                    : <Icon.Lock size={13} />}
                  <span className="text-3xs font-semibold">{t("lock.statusBadge")}</span>
                </button>
              ) : (
                <span
                  title={t("lock.bannerShared")}
                  className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-border/55 bg-ink-300/55 px-1.5 text-txt-3"
                >
                  <Icon.Lock size={13} />
                  <span className="text-3xs font-semibold">{t("lock.statusBadge")}</span>
                </span>
              )
            ) : null}
          </div>
          {editable ? (
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${
                saveStatus === "saved" ? "bg-emerald-400"
                  : saveStatus === "conflict" ? "bg-signal-400"
                  : "bg-amber-400"
              }`} />
              <SaveIndicator status={saveStatus} />
            </div>
          ) : locked ? (
            <div className="mt-0.5 text-2xs text-txt-4">{t("lock.statusHint")}</div>
          ) : null}
        </div>
        <div className="slides-editor-presence">{presence}</div>
        <div className="slides-editor-history flex shrink-0 items-center gap-1 border-l border-border/60 pl-2">
          <ToolButton onClick={onUndo} title={`${t("toolbar.undo")} (Ctrl+Z)`} disabled={!editable || !canUndo}>
            <Icon.RotateCcw size={15} />
          </ToolButton>
          <ToolButton onClick={onRedo} title={`${t("toolbar.redo")} (Ctrl+Y)`} disabled={!editable || !canRedo}>
            <Icon.RotateCcw size={15} className="-scale-x-100" />
          </ToolButton>
          <ToolButton onClick={onSave} title={`${t("toolbar.save")} (Ctrl+S)`} disabled={!editable}>
            <Icon.Save size={15} />
          </ToolButton>
        </div>

        <div className="slides-editor-actions ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onPresentFromCurrent}
            title={t("toolbar.presentCurrent")}
            aria-label={t("toolbar.presentCurrent")}
            className="btn-primary flex h-9 w-9 items-center justify-center p-0"
          >
            <Icon.Play size={16} />
          </button>
          <ToolButton
            onClick={onExportPdf}
            title={exportingPdf ? t("toolbar.exportPdfBusy") : t("toolbar.exportPdf")}
            disabled={exportingPdf}
          >
            {exportingPdf
              ? <Icon.RefreshCw size={15} className="animate-spin" />
              : <Icon.Pdf size={15} />}
          </ToolButton>
          <ToolButton
            onClick={onExportArchive}
            title={exportingArchive ? t("toolbar.exportArchiveBusy") : t("toolbar.exportArchive")}
            disabled={exportingArchive}
          >
            {exportingArchive
              ? <Icon.RefreshCw size={15} className="animate-spin" />
              : <Icon.Download size={15} />}
          </ToolButton>
          <span className="mx-1 h-6 w-px bg-border/60" />
          <ToolButton onClick={onOpenAbout} title={t("toolbar.about")}>
            <Icon.Info size={15} />
          </ToolButton>
          {/* Fullscreen *editing*, distinct from the Play button's slideshow:
              same editor, just given the whole screen for detailed work. */}
          <ToolButton
            onClick={onToggleEditorFullscreen}
            title={editorFullscreen ? t("toolbar.exitFullscreenEditor") : t("toolbar.fullscreenEditor")}
            active={editorFullscreen}
          >
            {editorFullscreen ? <Icon.Minimize size={15} /> : <Icon.Maximize size={15} />}
          </ToolButton>
        </div>
      </div>

      <>
          <div className="slides-ribbon-tabs border-t border-border/45 bg-ink-200/55">
            {(["home", "insert", "appearance", "format", "review"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={activeTab === tab ? "is-active" : ""}
              >
                {t(`toolbar.tabs.${tab}`)}
              </button>
            ))}
          </div>
          {/* Keyed by tab so each switch remounts and replays the entrance animation; the ribbon's
              fixed height keeps the canvas below from moving while it plays. */}
          <div key={activeTab} className="slides-ribbon slides-ribbon-panel bg-ink-200/55">
          <div
            className={`slides-ribbon-edit-controls${!editable ? " is-disabled" : ""}`}
            inert={!editable}
            aria-disabled={!editable}
          >
          {activeTab === "insert" ? (
            <InsertRibbon
              onAddText={onAddText}
              onAddShape={onAddShape}
              onAddLine={onAddLine}
              onAddImage={onAddImage}
              onAddTable={onAddTable}
              imageUploading={imageUploading}
              tablePickerOpen={tablePickerOpen}
              tableAnchor={tableAnchor}
              tableAnchorRef={tableAnchorRef}
              onOpenTablePicker={openTablePicker}
              onCloseTablePicker={() => setTablePickerOpen(false)}
            />
          ) : null}

          {activeTab === "home" ? (
            <HomeRibbon
              selected={selected}
              textFormatting={textFormatting}
              slideBackground={slideBackground}
              colourTargets={colourTargets}
              updateTextFormatting={updateTextFormatting}
              updateTextSpacing={updateTextSpacing}
              setSpacingDialogOpen={setSpacingDialogOpen}
              onUpdateElement={onUpdateElement}
              onSlideBackground={onSlideBackground}
              onDuplicateElement={onDuplicateElement}
              onReorder={onReorder}
              onDeleteElement={onDeleteElement}
            />
          ) : null}

          {activeTab === "appearance" ? (
            <AppearanceRibbon
              slideBackground={slideBackground}
              selected={selected}
              currentThemeId={currentThemeId}
              suggestedThemes={suggestedThemes}
              onSlideBackground={onSlideBackground}
              onAllSlideBackgrounds={onAllSlideBackgrounds}
              onUpdateElement={onUpdateElement}
              onOpenTemplates={onOpenTemplates}
              onApplyTheme={onApplyTheme}
            />
          ) : null}

          {activeTab === "format" ? (
            <FormatRibbon
              selected={selected}
              canDistribute={canDistribute}
              onAlignElements={onAlignElements}
              onDistributeElements={onDistributeElements}
              onUpdateElement={onUpdateElement}
            />
          ) : null}

          </div>

          {activeTab === "review" ? (
            <ReviewRibbon
              onPresentFromBeginning={onPresentFromBeginning}
              onPresentFromCurrent={onPresentFromCurrent}
              onExportPdf={onExportPdf}
              exportingPdf={exportingPdf}
              onExportArchive={onExportArchive}
              exportingArchive={exportingArchive}
              locked={locked}
              onToggleLock={onToggleLock}
              lockPending={lockPending}
            />
          ) : null}
        </div>
        </>

      {spacingDialogOpen && selected?.type === "text" ? (
        <SpacingDialog
          lineHeight={selected.lineHeight ?? DEFAULT_LINE_HEIGHT}
          letterSpacing={selected.letterSpacing ?? 0}
          onApply={({ lineHeight, letterSpacing }) =>
            updateTextSpacing({ lineHeight, letterSpacing })}
          onClose={() => setSpacingDialogOpen(false)}
        />
      ) : null}
    </div>
  );
}
