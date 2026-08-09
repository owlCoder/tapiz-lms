import type { ReactNode } from "react";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";
import type { CellSaveState } from "../../hooks/useSpreadsheets";
import { ScoreSheetCommandBar, type ScoreSheetCommandBarProps } from "./ScoreSheetCommandBar";
import { ScoreSheetTabs } from "./ScoreSheetTabs";
import { ScoreSheetStatusBar } from "./ScoreSheetStatusBar";
import { ScoreSheetWorkspaceHeader } from "./ScoreSheetWorkspaceHeader";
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
  onToggleFullscreen: () => void;
  onSelectSheet: (id: number) => void;
  onNewSheet: () => void;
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
  onToggleFullscreen,
  onSelectSheet,
  onNewSheet,
  commands,
  children,
}: ScoreSheetWorkspaceProps) {
  return (
    <section
      data-scoresheet-workspace="true"
      className={`scoresheet-workspace relative flex min-h-0 w-full flex-col overflow-hidden border border-border/55 bg-ink-100 shadow-sm ${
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
      />
      <ScoreSheetCommandBar {...commands} />
      <ScoreSheetStatusBar isLocked={isLocked} filterActive={filterActive} />
      <div className="scoresheet-workspace-canvas flex min-h-0 flex-1 flex-col">{children}</div>
      <ScoreSheetTabs
        sheets={sheets}
        activeSheetId={activeSheetId}
        onSelectSheet={onSelectSheet}
        onNewSheet={onNewSheet}
      />
    </section>
  );
}
