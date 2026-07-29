import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { TableSizePicker } from "../../../shared/components/ui/table/TableSizePicker";
import { Input, Select, Slider } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type {
  LineElement,
  ShapeElement,
  ShapeKind,
  Slide,
  SlideElement,
  TextElement,
} from "../models";
import type { DeckSaveStatus } from "../hooks";
import type { ElementAlign } from "./useDeckEditorManager";
import {
  docFromText,
  textFormattingOf,
  textOf,
  type TextFormatting,
} from "./textElementFormat";
import { DECK_TEMPLATES } from "../templates/deckTemplates";
import {
  DECK_FONT_CATEGORY_ORDER,
  deckFontsByCategory,
  isDeckFontId,
} from "../templates/deckFonts";
import { TapizColorPicker } from "./TapizColorPicker";
import { SpacingMenu, type SpacingPreset } from "./SpacingMenu";
import { SpacingDialog } from "./SpacingDialog";

/** PowerPoint's line-spacing presets, as multipliers of the font size. */
const LINE_HEIGHT_PRESETS: SpacingPreset[] = [1, 1.15, 1.5, 2, 2.5, 3]
  .map((value) => ({ value, label: value.toFixed(value === 1.15 ? 2 : 1) }));

/** Named letter-spacing steps, mirroring Word's Very Tight ... Very Loose scale. */
const LETTER_SPACING_PRESETS: { value: number; labelKey: string }[] = [
  { value: -1.5, labelKey: "inspector.tracking.veryTight" },
  { value: -0.75, labelKey: "inspector.tracking.tight" },
  { value: 0, labelKey: "inspector.tracking.normal" },
  { value: 1.5, labelKey: "inspector.tracking.loose" },
  { value: 3, labelKey: "inspector.tracking.veryLoose" },
];

/** Applied when an element has no explicit `lineHeight`; matches `.slides-text-content`. */
const DEFAULT_LINE_HEIGHT = 1.16;

interface SlideToolbarProps {
  deckTitle: string;
  slide: Slide | null;
  editable: boolean;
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
 * Align/distribute glyphs are drawn here rather than imported from `@tapizlabs/ui`: the lucide
 * re-exports for them were added to the design-system barrel but LMS consumes the published
 * package, so they only become importable after the next `@tapizlabs/ui` release. Swap these for
 * `Icon.AlignStartVertical` and friends once that lands.
 *
 * Each glyph is a rule (the edge being aligned to) plus two bars sitting against it.
 */
function AlignGlyphFor({ edge, size = 15 }: { edge: ElementAlign; size?: number }) {
  const vertical = edge === "top" || edge === "centerY" || edge === "bottom";
  // Bar offsets along the axis being aligned, as a fraction of the 24-unit viewBox.
  const rule = { left: 3, centerX: 12, right: 21, top: 3, centerY: 12, bottom: 21 }[edge];
  const bars = [
    { thickness: 5, length: 13 },
    { thickness: 5, length: 8 },
  ];

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      {vertical
        ? <line x1="2" y1={rule} x2="22" y2={rule} />
        : <line x1={rule} y1="2" x2={rule} y2="22" />}
      {bars.map(({ thickness, length }, index) => {
        // Second bar sits below (or right of) the first, both anchored on the rule.
        const cross = index === 0 ? 6 : 13.5;
        const start = edge === "centerX" || edge === "centerY"
          ? rule - length / 2
          : edge === "right" || edge === "bottom"
            ? rule - length
            : rule;
        return vertical
          ? <rect key={index} x={cross} y={start} width={thickness} height={length} rx="1" fill="currentColor" stroke="none" />
          : <rect key={index} x={start} y={cross} width={length} height={thickness} rx="1" fill="currentColor" stroke="none" />;
      })}
    </svg>
  );
}

function TableGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="5" width="16" height="14" rx="1" />
      <path d="M4 10h16M4 14.5h16M10 5v14M15 5v14" />
    </svg>
  );
}

function DistributeGlyph({ axis, size = 15 }: { axis: "horizontal" | "vertical"; size?: number }) {
  // Two edge rules with a bar centred between them: the gaps are what gets evened out.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      {axis === "horizontal" ? (
        <>
          <line x1="3" y1="2" x2="3" y2="22" />
          <line x1="21" y1="2" x2="21" y2="22" />
          <rect x="9.5" y="7" width="5" height="10" rx="1" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <line x1="2" y1="3" x2="22" y2="3" />
          <line x1="2" y1="21" x2="22" y2="21" />
          <rect x="7" y="9.5" width="10" height="5" rx="1" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

const ALIGN_ACTIONS: { edge: ElementAlign; labelKey: string }[] = [
  { edge: "left",    labelKey: "toolbar.alignLeft" },
  { edge: "centerX", labelKey: "toolbar.alignCenterX" },
  { edge: "right",   labelKey: "toolbar.alignRight" },
  { edge: "top",     labelKey: "toolbar.alignTop" },
  { edge: "centerY", labelKey: "toolbar.alignCenterY" },
  { edge: "bottom",  labelKey: "toolbar.alignBottom" },
];

const SHAPES: { kind: ShapeKind; Glyph: React.ComponentType<{ size?: number }>; labelKey: string }[] = [
  { kind: "rect", Glyph: Icon.Square, labelKey: "toolbar.rect" },
  { kind: "ellipse", Glyph: Icon.Circle, labelKey: "toolbar.ellipse" },
  { kind: "triangle", Glyph: Icon.Triangle, labelKey: "toolbar.triangle" },
];

/*
 * `format` exists to keep every tab on a single non-scrolling row. Appearance
 * used to carry Background + Themes + Position + Transform + Effects, which
 * overflowed the ribbon and hid its trailing groups behind a scrollbar; the
 * element-specific groups moved here. If a tab outgrows the width again, split
 * it the same way rather than making the ribbon scroll.
 */
type RibbonTab = "home" | "insert" | "appearance" | "format" | "review";

function ToolButton({
  onClick, title, disabled, active, children,
}: {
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
      disabled={disabled}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-txt-2 transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        active
          ? "border-primary-300/25 bg-primary-300/12 text-primary-300"
          : "border-transparent hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      {children}
    </button>
  );
}

function RibbonAction({
  icon,
  label,
  onClick,
  disabled,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        danger
          ? "text-signal-400 hover:bg-signal-400/10"
          : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function RibbonGroup({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`slides-ribbon-group ${className}`}>
      <div className="slides-ribbon-group-content">{children}</div>
      <span className="slides-ribbon-group-label">{label}</span>
    </section>
  );
}

function ReviewCommand({
  icon,
  label,
  description,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="slides-review-command disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="slides-review-command-icon">{icon}</span>
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
    </button>
  );
}

function SaveIndicator({ status }: { status: DeckSaveStatus }) {
  const { t } = useTranslation("slides");
  const map: Record<DeckSaveStatus, { label: string; className: string }> = {
    saved: { label: t("save.saved"), className: "text-txt-4" },
    saving: { label: t("save.saving"), className: "text-txt-3" },
    dirty: { label: t("save.dirty"), className: "text-txt-3" },
    conflict: { label: t("save.conflict"), className: "text-signal-400" },
  };
  const current = map[status];
  return <span className={`text-2xs ${current.className}`}>{current.label}</span>;
}

function AlignGlyph({ align }: { align: TextFormatting["align"] }) {
  const widths = align === "center" ? ["70%", "100%", "70%"]
    : align === "right" ? ["70%", "100%", "82%"]
    : ["70%", "100%", "82%"];
  return (
    <span className={`flex w-4 flex-col gap-0.5 ${align === "center" ? "items-center" : align === "right" ? "items-end" : "items-start"}`}>
      {widths.map((width, index) => (
        <span key={index} className="h-px bg-current" style={{ width }} />
      ))}
    </span>
  );
}

function MetricInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid min-w-29 grid-cols-[18px_1fr] items-center gap-1.5 text-2xs font-semibold text-txt-4">
      <span className="text-center">{label}</span>
      <span className="relative">
        <Input
          type="number"
          value={Math.round(value)}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-8 w-full px-2 pr-7 text-xs tabular-nums"
        />
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-3xs text-txt-4">
          px
        </span>
      </span>
    </label>
  );
}

function CompactSlider({
  label,
  value,
  valueLabel,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  valueLabel: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <Slider
      label={label}
      valueLabel={valueLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="slides-compact-slider"
    />
  );
}

function ThemePreview({
  themeId,
  active,
  onClick,
}: {
  themeId: string;
  active: boolean;
  onClick: () => void;
}) {
  const theme = DECK_TEMPLATES.find((candidate) => candidate.id === themeId) ?? DECK_TEMPLATES[0];
  return (
    <button
      type="button"
      onClick={onClick}
      title={theme.name}
      aria-label={theme.name}
      aria-pressed={active}
      className={`slides-theme-chip ${active ? "is-active" : ""}`}
    >
      <span>
        {[theme.palette.background, theme.palette.surface, theme.palette.accent, theme.palette.secondary].map((color) => (
          <i key={color} style={{ background: color }} />
        ))}
      </span>
      <small>{theme.name}</small>
    </button>
  );
}

export function SlideToolbar({
  deckTitle,
  slide,
  editable,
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
      <div className="flex h-14 items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={onBack}
          title={t("toolbar.back")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-txt-3 transition-colors hover:bg-ink-300 hover:text-txt-1"
        >
          <Icon.ChevronLeft size={17} />
        </button>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300">
          <Icon.Presentation size={16} />
        </span>
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-txt-1">{deckTitle}</span>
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
                  className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-primary-300/35 bg-primary-300/10 px-1.5 text-primary-300 transition-colors hover:bg-primary-300/20 disabled:opacity-60"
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
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${
              saveStatus === "saved" ? "bg-emerald-400"
                : saveStatus === "conflict" ? "bg-signal-400"
                : "bg-amber-400"
            }`} />
            {editable ? <SaveIndicator status={saveStatus} /> : (
              <span className="text-2xs text-txt-4">
                {locked ? t("lock.statusHint") : t("lease.readOnly")}
              </span>
            )}
          </div>
        </div>
        {presence}
        <span className="mx-1 h-7 w-px bg-border/60" />
        <ToolButton onClick={onUndo} title={`${t("toolbar.undo")} (Ctrl+Z)`} disabled={!editable || !canUndo}>
          <Icon.RotateCcw size={15} />
        </ToolButton>
        <ToolButton onClick={onRedo} title={`${t("toolbar.redo")} (Ctrl+Y)`} disabled={!editable || !canRedo}>
          <Icon.RotateCcw size={15} className="-scale-x-100" />
        </ToolButton>
        <ToolButton onClick={onSave} title={`${t("toolbar.save")} (Ctrl+S)`} disabled={!editable}>
          <Icon.Save size={15} />
        </ToolButton>

        <div className="ml-auto flex items-center gap-2">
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
            <button
              type="button"
              onClick={onOpenAbout}
              className="slides-ribbon-tabs-about"
            >
              <Icon.Info size={14} />
              {t("toolbar.about")}
            </button>
          </div>
          {/* Keyed by tab so each switch remounts and replays the entrance animation; the ribbon's
              fixed height keeps the canvas below from moving while it plays. */}
          <div key={activeTab} className="slides-ribbon slides-ribbon-panel bg-ink-200/55">
          {editable && activeTab === "insert" ? (
            <>
              <RibbonGroup label={t("toolbar.textGroup")}>
                <RibbonAction
                  icon={<Icon.Type size={15} />}
                  label={t("toolbar.text")}
                  onClick={onAddText}
                />
                <span className="px-1 text-3xs text-txt-4">{t("toolbar.textGroupHint")}</span>
              </RibbonGroup>
              <RibbonGroup label={t("toolbar.mediaGroup")}>
                <RibbonAction
                  icon={<Icon.Image size={15} />}
                  label={imageUploading ? t("toolbar.addImageBusy") : t("toolbar.addImage")}
                  onClick={onAddImage}
                  disabled={imageUploading}
                />
                <span className="px-1 text-3xs text-txt-4">{t("toolbar.mediaGroupHint")}</span>
              </RibbonGroup>
              <RibbonGroup label={t("toolbar.tableGroup")}>
                <div className="relative flex items-center" ref={tableAnchorRef}>
                  <RibbonAction
                    icon={<TableGlyph />}
                    label={t("toolbar.addTable")}
                    onClick={openTablePicker}
                  />
                  {tablePickerOpen ? (
                    <TableSizePicker
                      anchor={tableAnchor}
                      formatSize={(rows, cols) => t("toolbar.tableSize", { rows, cols })}
                      onClose={() => setTablePickerOpen(false)}
                      onPick={(rows, cols) => {
                        onAddTable(rows, cols);
                        setTablePickerOpen(false);
                      }}
                    />
                  ) : null}
                </div>
                <span className="px-1 text-3xs text-txt-4">{t("toolbar.tableGroupHint")}</span>
              </RibbonGroup>
              <RibbonGroup label={t("toolbar.shapesGroup")}>
                <div className="grid grid-cols-2 gap-x-1">
                  {SHAPES.map(({ kind, Glyph, labelKey }) => (
                    <RibbonAction
                      key={kind}
                      icon={<Glyph size={15} />}
                      label={t(labelKey)}
                      onClick={() => onAddShape(kind)}
                    />
                  ))}
                </div>
              </RibbonGroup>
              <RibbonGroup label={t("toolbar.linesGroup")}>
                <div className="grid grid-cols-2 gap-x-1">
                  <RibbonAction
                    icon={<Icon.Minus size={15} />}
                    label={t("toolbar.addLine")}
                    onClick={() => onAddLine(false)}
                  />
                  <RibbonAction
                    icon={<Icon.ArrowRight size={15} />}
                    label={t("toolbar.addArrow")}
                    onClick={() => onAddLine(true)}
                  />
                </div>
                <span className="px-1 text-3xs text-txt-4">{t("toolbar.linesGroupHint")}</span>
              </RibbonGroup>
            </>
          ) : null}

          {editable && activeTab === "home" ? <RibbonGroup label={t("toolbar.styleGroup")} className="slides-ribbon-style-group">
            <div className="flex items-center gap-1.5">
              <TapizColorPicker
                value={selected?.type === "text"
                  ? textFormatting?.color ?? "#171321"
                  : selected?.type === "shape"
                    ? (selected as ShapeElement).fill ?? "#7759c2"
                    : selected?.type === "line"
                      ? (selected as LineElement).stroke ?? "#171321"
                      : slideBackground}
                title={selected ? t(`inspector.type.${selected.type}`) : t("inspector.background")}
                onChange={(color) => {
                  if (!selected) {
                    onSlideBackground(color);
                    return;
                  }
                  // Text recolours through the formatting path; shapes and lines
                  // take the colour on the property their own type uses, so a
                  // mixed selection restyles every member appropriately.
                  updateTextFormatting({ color });
                  for (const element of colourTargets) {
                    if (element.type === "shape") {
                      onUpdateElement(element.id, { fill: color } as Partial<SlideElement>);
                    } else if (element.type === "line") {
                      onUpdateElement(element.id, { stroke: color } as Partial<SlideElement>);
                    }
                  }
                }}
              />
              {selected?.type === "text" && textFormatting ? (
                <>
                  <Select
                    value={textFormatting.fontFamily}
                    onChange={(event) => updateTextFormatting({ fontFamily: event.target.value })}
                    className="h-8 w-36 shrink-0 py-0 text-xs"
                    aria-label={t("inspector.font")}
                  >
                    {DECK_FONT_CATEGORY_ORDER.map((category) => (
                      <optgroup key={category} label={t(`inspector.fontCategory.${category}`)}>
                        {deckFontsByCategory(category).map((font) => (
                          // Rendering each name in its own face makes the choice
                          // visible before it is applied.
                          <option key={font.id} value={font.id} style={{ fontFamily: font.stack }}>
                            {font.id}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    {!isDeckFontId(textFormatting.fontFamily) ? (
                      // A deck authored with a family no longer offered keeps its
                      // value selectable, so opening the picker cannot silently
                      // rewrite existing formatting.
                      <option value={textFormatting.fontFamily}>{textFormatting.fontFamily}</option>
                    ) : null}
                  </Select>
                  <Input
                    type="number"
                    min={8}
                    max={320}
                    value={textFormatting.fontSize}
                    onChange={(event) => updateTextFormatting({
                      fontSize: Math.max(8, Math.min(320, Number(event.target.value))),
                    })}
                    className="h-8 w-16 shrink-0 px-2 text-xs tabular-nums"
                    aria-label={t("inspector.fontSize")}
                  />
                  <SpacingMenu
                    icon={<Icon.AlignJustify size={15} />}
                    title={t("inspector.lineHeight")}
                    presets={LINE_HEIGHT_PRESETS}
                    value={selected.lineHeight ?? DEFAULT_LINE_HEIGHT}
                    onChange={(lineHeight) => updateTextSpacing({ lineHeight })}
                    onOpenCustom={() => setSpacingDialogOpen(true)}
                  />
                </>
              ) : (
                <span className="px-1 text-xs text-txt-3">{t("toolbar.slideBackground")}</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {selected?.type === "text" && textFormatting ? (
                <>
                  <ToolButton
                    onClick={() => updateTextFormatting({ bold: !textFormatting.bold })}
                    title={t("inspector.bold")}
                    active={textFormatting.bold}
                  >
                    <span className="text-sm font-bold">B</span>
                  </ToolButton>
                  {(["left", "center", "right"] as const).map((align) => (
                    <ToolButton
                      key={align}
                      onClick={() => updateTextFormatting({ align })}
                      title={t(`inspector.align.${align}`)}
                      active={textFormatting.align === align}
                    >
                      <AlignGlyph align={align} />
                    </ToolButton>
                  ))}
                  <SpacingMenu
                    icon={<Icon.ChevronsLeftRight size={15} />}
                    title={t("inspector.letterSpacing")}
                    presets={LETTER_SPACING_PRESETS.map(({ value, labelKey }) => ({
                      value,
                      label: t(labelKey),
                    }))}
                    value={selected.letterSpacing ?? 0}
                    onChange={(letterSpacing) => updateTextSpacing({ letterSpacing })}
                    onOpenCustom={() => setSpacingDialogOpen(true)}
                  />
                </>
              ) : (
                <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectTextHint")}</span>
              )}
            </div>
          </RibbonGroup> : null}

          {editable && activeTab === "appearance" ? (
            <>
            <RibbonGroup label={t("toolbar.backgroundGroup")}>
              <div className="flex items-center gap-2">
                <TapizColorPicker
                  value={slideBackground}
                  title={t("inspector.background")}
                  onChange={onSlideBackground}
                />
                <span className="text-xs text-txt-3">{t("toolbar.slideBackground")}</span>
                <RibbonAction
                  icon={<Icon.Layers size={15} />}
                  label={t("toolbar.applyBackgroundToAll")}
                  onClick={() => onAllSlideBackgrounds(slideBackground)}
                />
                {selected?.type === "shape" ? (
                  <>
                    <TapizColorPicker
                      value={selected.fill ?? "#7759c2"}
                      title={t("inspector.fill")}
                      onChange={(fill) => onUpdateElement(selected.id, { fill } as Partial<SlideElement>)}
                    />
                    <TapizColorPicker
                      value={selected.stroke ?? "#171321"}
                      title={t("inspector.stroke")}
                      onChange={(stroke) => onUpdateElement(selected.id, { stroke } as Partial<SlideElement>)}
                    />
                  </>
                ) : null}
              </div>
            </RibbonGroup>
            <RibbonGroup label={t("toolbar.themesGroup")} className="slides-ribbon-themes-group">
              <div className="flex items-center gap-1.5">
                <ThemePreview
                  themeId={currentThemeId}
                  active
                  onClick={() => onApplyTheme(currentThemeId)}
                />
                {suggestedThemes.map((theme) => (
                  <ThemePreview
                    key={theme.id}
                    themeId={theme.id}
                    active={false}
                    onClick={() => onApplyTheme(theme.id)}
                  />
                ))}
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  title={t("toolbar.expandThemes")}
                  aria-label={t("toolbar.expandThemes")}
                  className="slides-theme-expand"
                >
                  <Icon.ChevronDown size={15} />
                </button>
              </div>
            </RibbonGroup>
            </>
          ) : null}

          {/* Shadow lives on `ElementBase`, and corner rounding now applies to images as
              well as rectangles, so this group serves both. Ellipses and triangles have no
              meaningful corner radius, so the slider is omitted for them. */}
          {editable && activeTab === "format" && (selected?.type === "shape" || selected?.type === "image") ? (
            <RibbonGroup label={t("toolbar.effectsGroup")}>
              <div className="flex items-center gap-2">
                <ToolButton
                  onClick={() => onUpdateElement(selected.id, {
                    shadow: selected.shadow ? undefined : {
                      color: "#171321", offsetX: 10, offsetY: 12, blur: 0,
                    },
                  } as Partial<SlideElement>)}
                  title={t("inspector.shadow")}
                  active={Boolean(selected.shadow)}
                >
                  <Icon.Layers size={15} />
                </ToolButton>
                {selected.type === "image" || selected.shape === "rect" ? (
                  <CompactSlider
                    min={0}
                    max={240}
                    value={selected.cornerRadius ?? 0}
                    valueLabel={`${Math.round(selected.cornerRadius ?? 0)}px`}
                    label={t("inspector.cornerRadius")}
                    onChange={(cornerRadius) => onUpdateElement(selected.id, { cornerRadius } as Partial<SlideElement>)}
                  />
                ) : null}
              </div>
              {selected.shadow ? (
                <div className="flex items-center gap-2">
                  <TapizColorPicker
                    value={selected.shadow.color}
                    title={t("inspector.shadowColor")}
                    onChange={(color) => onUpdateElement(selected.id, {
                      shadow: { ...selected.shadow!, color },
                    } as Partial<SlideElement>)}
                  />
                  <CompactSlider
                    min={-40}
                    max={40}
                    value={selected.shadow.offsetX}
                    valueLabel={`${selected.shadow.offsetX}px`}
                    label={t("inspector.shadowX")}
                    onChange={(offsetX) => onUpdateElement(selected.id, {
                      shadow: { ...selected.shadow!, offsetX },
                    } as Partial<SlideElement>)}
                  />
                  <CompactSlider
                    min={-40}
                    max={40}
                    value={selected.shadow.offsetY}
                    valueLabel={`${selected.shadow.offsetY}px`}
                    label={t("inspector.shadowY")}
                    onChange={(offsetY) => onUpdateElement(selected.id, {
                      shadow: { ...selected.shadow!, offsetY },
                    } as Partial<SlideElement>)}
                  />
                  <CompactSlider
                    min={0}
                    max={40}
                    value={selected.shadow.blur}
                    valueLabel={`${selected.shadow.blur}px`}
                    label={t("inspector.shadowBlur")}
                    onChange={(blur) => onUpdateElement(selected.id, {
                      shadow: { ...selected.shadow!, blur },
                    } as Partial<SlideElement>)}
                  />
                </div>
              ) : null}
            </RibbonGroup>
          ) : null}

          {editable && activeTab === "format" ? <RibbonGroup label={t("toolbar.positionGroup")}>
            {selected ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                <>
                  <MetricInput label="X" value={selected.x} onChange={(x) => onUpdateElement(selected.id, { x })} />
                  <MetricInput label="Y" value={selected.y} onChange={(y) => onUpdateElement(selected.id, { y })} />
                  <MetricInput label="W" value={selected.w} onChange={(w) => onUpdateElement(selected.id, { w })} />
                  <MetricInput label="H" value={selected.h} onChange={(h) => onUpdateElement(selected.id, { h })} />
                </>
              </div>
            ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
          </RibbonGroup> : null}

          {/* Two or more elements align to the selection's bounding box; a lone element aligns to
              the slide. Distribute evens out the gaps and needs at least three. */}
          {editable && activeTab === "format" ? <RibbonGroup label={t("toolbar.alignGroup")}>
            {selected ? (
              <div className="grid grid-cols-4 gap-x-1">
                {ALIGN_ACTIONS.map(({ edge, labelKey }) => (
                  <ToolButton
                    key={edge}
                    onClick={() => onAlignElements(edge)}
                    title={t(labelKey)}
                  >
                    <AlignGlyphFor edge={edge} />
                  </ToolButton>
                ))}
                <ToolButton
                  onClick={() => onDistributeElements("horizontal")}
                  title={t("toolbar.distributeH")}
                  disabled={!canDistribute}
                >
                  <DistributeGlyph axis="horizontal" />
                </ToolButton>
                <ToolButton
                  onClick={() => onDistributeElements("vertical")}
                  title={t("toolbar.distributeV")}
                  disabled={!canDistribute}
                >
                  <DistributeGlyph axis="vertical" />
                </ToolButton>
              </div>
            ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
          </RibbonGroup> : null}

          {editable && activeTab === "format" ? <RibbonGroup label={t("toolbar.transformGroup")}>
            {selected ? (
              <>
                <CompactSlider
                  min={0}
                  max={360}
                  value={selected.rotation}
                  valueLabel={`${Math.round(selected.rotation)}°`}
                  label={t("inspector.rotation")}
                  onChange={(rotation) => onUpdateElement(selected.id, { rotation })}
                />
                <CompactSlider
                  min={10}
                  max={100}
                  value={Math.round((selected.opacity ?? 1) * 100)}
                  valueLabel={`${Math.round((selected.opacity ?? 1) * 100)}%`}
                  label={t("inspector.opacity")}
                  onChange={(opacity) => onUpdateElement(selected.id, { opacity: opacity / 100 })}
                />
              </>
            ) : <span className="px-1 text-3xs text-txt-4">{t("toolbar.selectHint")}</span>}
          </RibbonGroup> : null}

          {editable && activeTab === "home" ? <RibbonGroup label={t("toolbar.arrangeGroup")}>
            <div className="grid grid-cols-2 gap-x-1">
              <RibbonAction
                icon={<Icon.Copy size={15} />}
                label={t("toolbar.duplicate")}
                onClick={onDuplicateElement}
                disabled={!selected}
              />
              <RibbonAction
                icon={<Icon.ChevronsUp size={15} />}
                label={t("toolbar.bringFront")}
                onClick={() => onReorder("front")}
                disabled={!selected}
              />
              <RibbonAction
                icon={<Icon.ChevronsDown size={15} />}
                label={t("toolbar.sendBack")}
                onClick={() => onReorder("back")}
                disabled={!selected}
              />
              <RibbonAction
                icon={<Icon.Trash size={15} />}
                label={t("toolbar.deleteElement")}
                onClick={onDeleteElement}
                disabled={!selected}
                danger
              />
            </div>
          </RibbonGroup> : null}

          {/* Locked decks say so once, on the title badge above. Only the lease-based
              read-only case still needs explaining here, since its cause is not obvious. */}
          {!editable && !locked && activeTab !== "review" ? (
            <RibbonGroup label={t("toolbar.readOnlyGroup")}>
              <div className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-300/55 px-3 py-2">
                <Icon.Lock size={17} className="text-txt-4" />
                <div>
                  <strong className="block text-xs font-semibold text-txt-2">
                    {t("toolbar.readOnlyTitle")}
                  </strong>
                  <span className="block text-3xs text-txt-4">
                    {t("toolbar.readOnlyHint")}
                  </span>
                </div>
              </div>
            </RibbonGroup>
          ) : null}

          {activeTab === "review" ? (
            <RibbonGroup label={t("toolbar.startSlideShowGroup")} className="slides-review-command-group">
              <div className="slides-review-command-row">
                <ReviewCommand
                  icon={<Icon.Presentation size={19} />}
                  label={t("toolbar.presentBeginning")}
                  description={t("toolbar.presentBeginningHint")}
                  onClick={onPresentFromBeginning}
                />
                <ReviewCommand
                  icon={<Icon.Play size={19} />}
                  label={t("toolbar.presentCurrent")}
                  description={t("toolbar.presentCurrentHint")}
                  onClick={onPresentFromCurrent}
                />
              </div>
            </RibbonGroup>
          ) : null}

          {activeTab === "review" ? (
            <RibbonGroup label={t("toolbar.exportGroup")} className="slides-review-command-group">
              <div className="slides-review-command-row">
                <ReviewCommand
                  icon={exportingPdf
                    ? <Icon.RefreshCw size={19} className="animate-spin" />
                    : <Icon.Pdf size={19} />}
                  label={exportingPdf ? t("toolbar.exportPdfBusy") : t("toolbar.exportPdf")}
                  description={t("toolbar.exportPdfHint")}
                  onClick={onExportPdf}
                  disabled={exportingPdf}
                />
                <ReviewCommand
                  icon={exportingArchive
                    ? <Icon.RefreshCw size={19} className="animate-spin" />
                    : <Icon.Download size={19} />}
                  label={exportingArchive ? t("toolbar.exportArchiveBusy") : t("toolbar.exportArchive")}
                  description={t("toolbar.exportArchiveHint")}
                  onClick={onExportArchive}
                  disabled={exportingArchive}
                />
              </div>
            </RibbonGroup>
          ) : null}

          {/* Owner-only: `onToggleLock` is simply absent for shares, so no control renders. */}
          {activeTab === "review" && onToggleLock ? (
            <RibbonGroup label={t("toolbar.protectGroup")}>
              <ReviewCommand
                /* Shows the action, not the state: an open padlock when clicking
                   would unlock, a closed one when clicking would lock. */
                icon={lockPending
                  ? <Icon.RefreshCw size={19} className="animate-spin" />
                  : locked
                    ? <Icon.Unlock size={19} className="text-primary-300" />
                    : <Icon.Lock size={19} />}
                label={locked ? t("lock.unlockAction") : t("lock.lockAction")}
                description={locked ? t("lock.unlockHint") : t("lock.lockHint")}
                onClick={onToggleLock}
                disabled={lockPending}
              />
            </RibbonGroup>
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
