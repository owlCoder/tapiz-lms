import { Button, Edit, Lock, Maximize, Minimize, Save, TableProperties } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { CellSaveState } from "../../hooks/useSpreadsheets";

interface ScoreSheetWorkspaceHeaderProps {
  name: string;
  academicYear: string;
  saveState: CellSaveState;
  isLocked: boolean;
  fullscreenAvailable: boolean;
  isFullscreen: boolean;
  nativeFullscreenSupported: boolean;
  onToggleFullscreen: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  renaming?: boolean;
  /** Absent when the sheet cannot be renamed (locked, or a read-only demo). */
  onStartRename?: () => void;
  onCancelRename?: () => void;
  onRename?: (name: string) => void;
}

function UndoGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>;
}

function RedoGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>;
}

export function ScoreSheetWorkspaceHeader({
  name,
  academicYear,
  saveState,
  isLocked,
  fullscreenAvailable,
  isFullscreen,
  nativeFullscreenSupported,
  onToggleFullscreen,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  renaming = false,
  onStartRename,
  onCancelRename,
  onRename,
}: ScoreSheetWorkspaceHeaderProps) {
  const { t } = useNamespace("scoresheet");
  const fullscreenLabel = nativeFullscreenSupported
    ? (isFullscreen ? t("workspace.fullscreen.exit") : t("workspace.fullscreen.enter"))
    : (isFullscreen ? t("workspace.fullscreen.exitFocus") : t("workspace.fullscreen.enterFocus"));

  return (
    <header className="scoresheet-workspace-header flex shrink-0 items-center gap-3 border-b border-border/55 bg-ink-100 px-3 text-txt-1">
      <span className="tapiz-icon-tile flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
        <TableProperties size={16} />
      </span>
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          {renaming ? (
            <input
              autoFocus
              defaultValue={name}
              maxLength={100}
              aria-label={t("workspace.renameLabel")}
              className="h-7 w-56 max-w-full rounded-md border border-border bg-ink-000 px-2 text-sm font-semibold text-txt-1 outline-none focus:border-primary-300"
              onFocus={(e) => e.currentTarget.select()}
              onKeyDown={(e) => {
                if (e.key === "Enter") onRename?.(e.currentTarget.value);
                if (e.key === "Escape") onCancelRename?.();
              }}
              onBlur={(e) => onRename?.(e.currentTarget.value)}
            />
          ) : (
            <span className="truncate text-sm font-semibold text-txt-1" title={name} onDoubleClick={onStartRename}>{name}</span>
          )}
          {onStartRename && !renaming && (
            <button type="button" className="scoresheet-header-tool" onClick={onStartRename} title={t("workspace.rename")} aria-label={t("workspace.rename")}>
              <Edit size={13} />
            </button>
          )}
          <span className="hidden shrink-0 rounded-md bg-ink-200 px-1.5 py-0.5 text-2xs font-medium text-txt-3 sm:inline-flex">{academicYear}</span>
        </div>
        <p className="mt-0.5 truncate text-2xs text-txt-4 sm:hidden">{academicYear}</p>
      </div>

      <span className="mx-1 h-7 w-px shrink-0 bg-border/60" />
      <button type="button" className="scoresheet-header-tool" onClick={onUndo} disabled={!canUndo || isLocked} title={`${t("workspace.undo")} (Ctrl+Z)`} aria-label={t("workspace.undo")}>
        <UndoGlyph />
      </button>
      <button type="button" className="scoresheet-header-tool" onClick={onRedo} disabled={!canRedo || isLocked} title={`${t("workspace.redo")} (Ctrl+Y)`} aria-label={t("workspace.redo")}>
        <RedoGlyph />
      </button>
      <button type="button" className="scoresheet-header-tool" onClick={onSave} disabled={isLocked} title={`${t("workspace.saveNow")} (Ctrl+S)`} aria-label={t("workspace.saveNow")}>
        <Save size={15} />
      </button>

      <div className="ml-auto flex min-w-0 items-center gap-2">
        <div className="hidden items-center gap-2 sm:flex">
          {isLocked && (
            <span className="flex h-6 items-center gap-1 whitespace-nowrap rounded-md border border-warn/25 bg-warn/8 px-1.5 text-2xs font-semibold text-warn">
              <Lock size={12} /> {t("workspace.locked")}
            </span>
          )}
        </div>
        <div aria-live="polite" aria-atomic="true" className="scoresheet-save-state flex items-center gap-1.5 whitespace-nowrap text-2xs font-medium text-txt-3">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              saveState === "error" ? "bg-warn" : saveState === "saving" ? "animate-pulse bg-amber-400" : "bg-emerald-400"
            }`}
          />
          <span className="sr-only sm:not-sr-only">{t(`workspace.save.${saveState}`)}</span>
        </div>
        {fullscreenAvailable && (
          <Button
            className="scoresheet-fullscreen-control"
            variant="ghost"
            size="sm"
            iconOnly
            icon={isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
            title={fullscreenLabel}
            aria-label={fullscreenLabel}
            aria-pressed={isFullscreen}
            onClick={() => { void onToggleFullscreen(); }}
          />
        )}
      </div>
    </header>
  );
}
