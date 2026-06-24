type ColumnType = "text" | "number" | "formula";

export interface Column {
  id: number;
  name: string;
  type: ColumnType;
  formula: string | null;
  position: number;
  maxPoints: number | null;
  passThreshold: number | null;
  isHidden: boolean;
}
