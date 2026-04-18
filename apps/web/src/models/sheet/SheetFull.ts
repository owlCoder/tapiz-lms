import { SheetRow } from "./SheetRow";
import { SheetSummary } from "./SheetSummary";

export interface SheetFull extends SheetSummary {
  rows: SheetRow[];
}
