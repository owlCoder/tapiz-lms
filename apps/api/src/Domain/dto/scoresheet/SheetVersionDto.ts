export interface SheetVersionSummaryDto {
  id: number;
  sheetId: number;
  label: string;
  createdAt: string;
  createdByName: string;
}

export interface SheetVersionFullDto extends SheetVersionSummaryDto {
  snapshot: object;
}
