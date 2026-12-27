import type { CellSaveState } from "../../hooks/useSpreadsheets";
import type { SheetWorkspaceActions } from "../sheet/sheetActions.types";

export interface ScoreSheetToolbarProps {
  sheetName: string;
  onNewSheet: () => void;
  renaming: boolean;
  /** Absent when the sheet cannot be renamed (locked, or a read-only demo). */
  onStartRename?: () => void;
  onCancelRename: () => void;
  onRename: (name: string) => void;
  saveState: CellSaveState;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  hiddenCount: number;
  isLocked: boolean;
  isReadOnly: boolean;
  hasFilter: boolean;
  /** Whether a filter is narrowing the rows right now. */
  filterActive: boolean;
  onUnhideAll: () => void;
  onToggleFilter: () => void;
  onAddCol: () => void;
  onLockToggle: () => void;
  onToggleStats: () => void;
  actionBar: SheetWorkspaceActions;
  fullscreenAvailable: boolean;
  isFullscreen: boolean;
  nativeFullscreenSupported: boolean;
  onToggleFullscreen: () => void;
}
