export interface ScoreCellValueDto {
  rowId: number;
  columnId: number;
  value: string;
}

export interface ScoreTransferColumnMappingDto {
  sourceColId: number;
  targetColId: number;
}

export interface ScoreTransferResultDto {
  transferred: number;
}

export interface CreateSheetVersionDto {
  sheetId: number;
  assistantId: number;
  label: string;
  snapshot: object;
}
