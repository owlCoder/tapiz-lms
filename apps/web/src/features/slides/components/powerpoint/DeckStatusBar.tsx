import { useTranslation } from "react-i18next";
import { FileText } from "@tapizlabs/ui";

interface DeckStatusBarProps {
  slide: number;
  slideCount: number;
  notesOpen: boolean;
  onToggleNotes: () => void;
  /** `null` fits the slide into the space there is. */
  zoom: number | null;
  onZoom: (zoom: number | null) => void;
}

const MIN = 0.25;
const MAX = 3;
const STEP = "flex size-6 cursor-pointer items-center justify-center rounded-md text-base leading-none text-txt-2 hover:bg-(--tapiz-hover) disabled:opacity-40";

/** Which slide is open and the notes switch on the left, the zoom on the right. */
export function DeckStatusBar({ slide, slideCount, notesOpen, onToggleNotes, zoom, onZoom }: DeckStatusBarProps) {
  const { t } = useTranslation("slides");
  const value = zoom ?? 1;
  const set = (next: number) => onZoom(Math.min(MAX, Math.max(MIN, Math.round(next * 100) / 100)));

  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-(--tapiz-card-border) bg-(--tapiz-bg-surface) px-3 py-1 text-xs whitespace-nowrap text-txt-3">
      <span>{t("ribbon.slideOf", { n: slide, total: slideCount })}</span>
      <button
        type="button"
        aria-pressed={notesOpen}
        onClick={onToggleNotes}
        className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 font-medium hover:bg-(--tapiz-hover) hover:text-txt-1 ${notesOpen ? "bg-(--tapiz-accent-soft) text-txt-1" : ""}`}
      >
        <FileText size={13} aria-hidden="true" />
        {t("ribbon.notes")}
      </button>
      <span className="ml-auto flex items-center gap-1">
        <button type="button" className={STEP} title={t("toolbar.zoomOut")} aria-label={t("toolbar.zoomOut")} disabled={value <= MIN} onClick={() => set(value - 0.1)}>−</button>
        <input
          type="range"
          className="hidden w-32 cursor-pointer accent-(--tapiz-accent) sm:block"
          aria-label={t("toolbar.zoomIn")}
          min={MIN * 100}
          max={MAX * 100}
          step={5}
          value={Math.round(value * 100)}
          onChange={(event) => set(Number(event.target.value) / 100)}
        />
        <button type="button" className={STEP} title={t("toolbar.zoomIn")} aria-label={t("toolbar.zoomIn")} disabled={value >= MAX} onClick={() => set(value + 0.1)}>+</button>
        <button type="button" title={t("toolbar.zoomReset")} onClick={() => onZoom(null)} className="min-w-12 cursor-pointer rounded-md py-0.5 text-center font-semibold tabular-nums text-txt-2 hover:bg-(--tapiz-hover)">
          {zoom === null ? t("toolbar.zoomFit") : `${Math.round(zoom * 100)}%`}
        </button>
      </span>
    </div>
  );
}
