export type CellChange = {
  type: "cell";
  studentName: string;
  indexNumber: string | null;
  columnName: string;
  oldValue: string | null;
  newValue: string | null;
};

export type RowChange =
  | { type: "row"; kind: "added"; studentName: string; indexNumber: string | null }
  | { type: "row"; kind: "removed"; studentName: string; indexNumber: string | null };

export type ColChange =
  | { type: "col"; kind: "added"; name: string }
  | { type: "col"; kind: "removed"; name: string }
  | { type: "col"; kind: "renamed"; oldName: string; newName: string };

export type UnifiedChange = CellChange | RowChange | ColChange;