import { useTranslation } from "react-i18next";

interface DocumentStatusBarProps {
  page: number;
  pageCount: number;
  words: number;
  zoom: number;
  min: number;
  max: number;
  onZoom: (zoom: number) => void;
  onResetZoom: () => void;
}

const STEP = "flex size-6 cursor-pointer items-center justify-center rounded-md text-base leading-none text-txt-2 hover:bg-(--tapiz-hover) disabled:opacity-40";

/** Page and word count on the left, the zoom on the right. */
export function DocumentStatusBar({ page, pageCount, words, zoom, min, max, onZoom, onResetZoom }: DocumentStatusBarProps) {
  const { t } = useTranslation("documents");
  const clamp = (value: number) => Math.min(max, Math.max(min, Math.round(value * 100) / 100));

  return (
    <div className="flex shrink-0 items-center gap-4 border-t border-(--tapiz-card-border) bg-(--tapiz-bg-surface) px-3 py-1 text-xs text-txt-3">
      <span>{t("editor.pageOf", { n: page, total: pageCount })}</span>
      <span>{words} {t("review.words").toLowerCase()}</span>
      <span className="ml-auto flex items-center gap-1">
        <button type="button" className={STEP} title={t("editor.zoomOut")} aria-label={t("editor.zoomOut")} disabled={zoom <= min} onClick={() => onZoom(clamp(zoom - 0.1))}>−</button>
        <input
          type="range"
          className="hidden w-32 cursor-pointer accent-(--tapiz-accent) sm:block"
          aria-label={t("editor.zoomIn")}
          min={min * 100}
          max={max * 100}
          step={5}
          value={Math.round(zoom * 100)}
          onChange={(event) => onZoom(clamp(Number(event.target.value) / 100))}
        />
        <button type="button" className={STEP} title={t("editor.zoomIn")} aria-label={t("editor.zoomIn")} disabled={zoom >= max} onClick={() => onZoom(clamp(zoom + 0.1))}>+</button>
        <button type="button" title={t("editor.zoomReset")} onClick={onResetZoom} className="min-w-12 cursor-pointer rounded-md py-0.5 text-center font-semibold tabular-nums text-txt-2 hover:bg-(--tapiz-hover)">
          {Math.round(zoom * 100)}%
        </button>
      </span>
    </div>
  );
}
