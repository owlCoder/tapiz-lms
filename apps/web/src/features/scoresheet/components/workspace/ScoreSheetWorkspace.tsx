import { useState, type ReactNode } from "react";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";
import type { CellSaveState } from "../../hooks/useSpreadsheets";
import { ScoreSheetCommandBar, type ScoreSheetCommandBarProps } from "./ScoreSheetCommandBar";
import { ScoreSheetTabs } from "./ScoreSheetTabs";
import { ScoreSheetStatusBar } from "./ScoreSheetStatusBar";
import { ScoreSheetWorkspaceHeader } from "./ScoreSheetWorkspaceHeader";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import "./scoresheetWorkspace.css";

interface ScoreSheetWorkspaceProps {
  sheetName: string;
  academicYear: string;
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
  commands: ScoreSheetCommandBarProps;
  children: ReactNode;
}

export function ScoreSheetWorkspace({
  sheetName,
  academicYear,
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
      className={`${fullscreenTransitionClassName} scoresheet-workspace relative flex min-h-0 w-full flex-col overflow-hidden border border-border/55 bg-ink-100 shadow-sm ${
        isFullscreen ? "scoresheet-workspace--viewport" : "rounded-2xl"
      }`}
    >
      <ScoreSheetWorkspaceHeader
        name={sheetName}
        academicYear={academicYear}
        saveState={saveState}
        isLocked={isLocked}
        fullscreenAvailable={fullscreenAvailable}
        isFullscreen={isFullscreen}
        nativeFullscreenSupported={nativeFullscreenSupported}
        onToggleFullscreen={onToggleFullscreen}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={onUndo}
        onRedo={onRedo}
        onSave={onSave}
        renaming={renaming && canRename}
        onStartRename={startRename}
        onCancelRename={() => setRenaming(false)}
        onRename={async (name) => { setRenaming(false); await onRenameSheet?.(name); }}
      />
      <ScoreSheetCommandBar {...commands} />
      <ScoreSheetStatusBar isLocked={isLocked} filterActive={filterActive} />
      <div className="scoresheet-workspace-canvas flex min-h-0 flex-1 flex-col">
        {contentLoading ? (
          <PageLoadingState size="compact" className="min-h-0 flex-1" />
        ) : children}
      </div>
      <ScoreSheetTabs
        sheets={sheets}
        activeSheetId={activeSheetId}
        onSelectSheet={onSelectSheet}
        onNewSheet={onNewSheet}
        onRenameActive={startRename}
      />
    </section>
  );
}
