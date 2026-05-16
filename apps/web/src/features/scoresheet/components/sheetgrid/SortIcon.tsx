// Small up/down arrow icon indicating sort direction in table headers.
import { ChevronUp, ChevronDown } from "../../../../shared/components/icons";

interface SortIconProps {
  colId: number | "studentName" | "indexNumber";
  sortConfig: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" };
}

export function SortIcon({ colId, sortConfig }: SortIconProps) {
  if (sortConfig.colId !== colId) {
    return <ChevronUp size={11} className="opacity-30" />;
  }
  return sortConfig.dir === "asc"
    ? <ChevronUp size={11} className="text-primary-600" />
    : <ChevronDown size={11} className="text-primary-600" />;
}
