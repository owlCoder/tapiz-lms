import { Button, Lock, Maximize, Minimize, TableProperties } from "@tapizlabs/ui";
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
}: ScoreSheetWorkspaceHeaderProps) {
  const { t } = useNamespace("scoresheet");
  const fullscreenLabel = nativeFullscreenSupported
    ? (isFullscreen ? t("workspace.fullscreen.exit") : t("workspace.fullscreen.enter"))
    : (isFullscreen ? t("workspace.fullscreen.exitFocus") : t("workspace.fullscreen.enterFocus"));

  return (
    <header className="scoresheet-workspace-header flex shrink-0 items-center gap-3 border-b border-border/55 bg-ink-100 px-4 text-txt-1">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
        <TableProperties size={16} />
      </span>
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[0.95rem] font-semibold tracking-[-0.01em] text-txt-1" title={name}>{name}</span>
          <span className="hidden shrink-0 rounded-md bg-ink-200 px-1.5 py-0.5 text-2xs font-medium text-txt-3 sm:inline-flex">{academicYear}</span>
        </div>
        <p className="mt-0.5 truncate text-2xs text-txt-4 sm:hidden">{academicYear}</p>
      </div>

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
          {t(`workspace.save.${saveState}`)}
        </div>
        {fullscreenAvailable && (
          <Button
            variant={isFullscreen ? "muted-primary" : "ghost"}
            size="sm"
            iconOnly={!isFullscreen}
            icon={isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
            title={fullscreenLabel}
            onClick={() => { void onToggleFullscreen(); }}
          >
            {isFullscreen ? fullscreenLabel : null}
          </Button>
        )}
      </div>
    </header>
  );
}
