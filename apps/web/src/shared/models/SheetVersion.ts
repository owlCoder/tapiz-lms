import { SheetFull } from "./SheetFull";

export interface SheetVersion {
  id: number;
  sheetId: number;
  label: string;
  createdAt: string;
  createdByName: string;
  snapshot: SheetFull;
}

export interface SheetVersionSummary {
  id: number;
  sheetId: number;
  label: string;
  createdAt: string;
  createdByName: string;
}
