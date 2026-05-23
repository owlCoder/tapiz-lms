import { Column } from "./Column";

export interface SheetSummary {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  isLocked: boolean;
  createdAt: string;
  columns: Column[];
}
