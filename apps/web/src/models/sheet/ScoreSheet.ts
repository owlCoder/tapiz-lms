import { Column } from "./Column";
import { ScoreRow } from "./ScoreRow";

export interface ScoreSheet {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  columns: Column[];
  rows: ScoreRow[];
}
