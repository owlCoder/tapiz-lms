import { useState, type ReactNode } from "react";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";
import type { CellSaveState } from "../../hooks/useSpreadsheets";
import { ScoreSheetStatusBar } from "./ScoreSheetStatusBar";
import { ScoreSheetToolbar } from "./ScoreSheetToolbar";
import type { ScoreSheetToolbarProps } from "./scoreSheetToolbar.types";
import { SheetTabsBar } from "./SheetTabsBar";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import "./scoresheetWorkspace.css";

interface ScoreSheetWorkspaceProps {
  sheetName: string;
  sheets: SheetSummary[];
  activeSheetId: number | null;
  saveState: CellSaveState;
  isLocked: boolean;
  filterActive: boolean;
  fullscreenAvailable: boolean;
  isFullscreen: boolean;
  nativeFullscreenSupported: boolean;
  fullscreenTransitionClassName: string;
  onToggleFullscreen: () => void;
  onSelectSheet: (id: number) => void;
  onNewSheet: () => void;
  onRenameSheet?: (name: string) => Promise<void> | void;
  contentLoading: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  commands: Pick<ScoreSheetToolbarProps,
    "searchQuery" | "onSearchChange" | "hiddenCount" | "isReadOnly" | "hasFilter"
    | "onUnhideAll" | "onToggleFilter" | "onAddCol" | "onLockToggle" | "onToggleStats" | "actionBar">;
  children: ReactNode;
}

export function ScoreSheetWorkspace({
  sheetName,
  sheets,
  activeSheetId,
  saveState,
  isLocked,
  filterActive,
  fullscreenAvailable,
  isFullscreen,
  nativeFullscreenSupported,
  fullscreenTransitionClassName,
  onToggleFullscreen,
  onSelectSheet,
  onNewSheet,
  onRenameSheet,
  contentLoading,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  commands,
  children,
}: ScoreSheetWorkspaceProps) {
  const [renaming, setRenaming] = useState(false);
  const canRename = Boolean(onRenameSheet) && !isLocked;
  const startRename = canRename ? () => setRenaming(true) : undefined;

  return (
    <section
      data-scoresheet-workspace="true"
      aria-busy={contentLoading}
      className={`${fullscreenTransitionClassName} scoresheet-workspace relative flex min-h-0 w-full flex-col overflow-hidden bg-ink-100 ${
        isFullscreen ? "scoresheet-workspace--viewport" : "tapiz-card rounded-xl"
      }`}
    >
      <ScoreSheetToolbar
        {...commands}
        filterActive={filterActive}
        sheetName={sheetName}
        onNewSheet={onNewSheet}
        renaming={renaming && canRename}
        onStartRename={startRename}
        onCancelRename={() => setRenaming(false)}
        onRename={(name) => { setRenaming(false); void onRenameSheet?.(name); }}
        saveState={saveState}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={onUndo}
        onRedo={onRedo}
        onSave={onSave}
        isLocked={isLocked}
        fullscreenAvailable={fullscreenAvailable}
        isFullscreen={isFullscreen}
        nativeFullscreenSupported={nativeFullscreenSupported}
        onToggleFullscreen={onToggleFullscreen}
      />
      <ScoreSheetStatusBar isLocked={isLocked} filterActive={filterActive} />
      <div className="scoresheet-workspace-canvas flex min-h-0 flex-1 flex-col">
        {contentLoading ? (
          <PageLoadingState size="compact" className="min-h-0 flex-1" />
        ) : children}
      </div>
      <SheetTabsBar sheets={sheets} activeSheetId={activeSheetId} onSelectSheet={onSelectSheet} onNewSheet={onNewSheet} onStartRename={startRename} />
    </section>
  );
}
