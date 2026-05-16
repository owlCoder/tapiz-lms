import { Column } from "./Column";

export interface SheetSummary {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  columns: Column[];
}
