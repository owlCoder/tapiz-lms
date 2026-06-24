import { useCallback, useMemo, useState } from "react";
import type { Column } from "../../../shared/models/Column";
import type { SheetRow } from "../../../shared/models/SheetRow";

export type FilterOperator = ">" | "<" | ">=" | "<=" | "=" | "!=";
export type FilterLogic = "AND" | "OR";

export interface FilterCondition {
  id: string;
  columnId: number;
  operator: FilterOperator;
  value: string;
}

export interface SheetFilterState {
  conditions: FilterCondition[];
  logic: FilterLogic;
  active: boolean;
}

const INITIAL_FILTER_STATE: SheetFilterState = {
  conditions: [],
  logic: "AND",
  active: false,
};

function matchesOperator(left: number, operator: FilterOperator, right: number) {
  switch (operator) {
    case ">": return left > right;
    case "<": return left < right;
    case ">=": return left >= right;
    case "<=": return left <= right;
    case "=": return left === right;
    case "!=": return left !== right;
    default: return false;
  }
}

export function useSheetFilter(rows: SheetRow[], columns: Column[]) {
  const [filterState, setFilterState] = useState<SheetFilterState>(INITIAL_FILTER_STATE);

  const addCondition = useCallback(() => {
    const firstColumn = columns[0];
    if (!firstColumn) return;
    setFilterState((prev) => ({
      ...prev,
      conditions: [
        ...prev.conditions,
        {
          id: crypto.randomUUID(),
          columnId: firstColumn.id,
          operator: ">=",
          value: "",
        },
      ],
    }));
  }, [columns]);

  const removeCondition = useCallback((id: string) => {
    setFilterState((prev) => {
      const conditions = prev.conditions.filter((condition) => condition.id !== id);
      return {
        ...prev,
        conditions,
        active: conditions.length === 0 ? false : prev.active,
      };
    });
  }, []);

  const updateCondition = useCallback((id: string, patch: Partial<FilterCondition>) => {
    setFilterState((prev) => ({
      ...prev,
      conditions: prev.conditions.map((condition) =>
        condition.id === id ? { ...condition, ...patch } : condition,
      ),
    }));
  }, []);

  const setLogic = useCallback((logic: FilterLogic) => {
    setFilterState((prev) => ({ ...prev, logic }));
  }, []);

  const setActive = useCallback((active: boolean) => {
    setFilterState((prev) => ({ ...prev, active }));
  }, []);

  const reset = useCallback(() => {
    setFilterState(INITIAL_FILTER_STATE);
  }, []);

  const matchingRows = useMemo(() => {
    if (filterState.conditions.length === 0) return [];

    return rows.filter((row) => {
      const results = filterState.conditions.map((condition) => {
        const rawCellValue = row.computedCells[condition.columnId];
        const cellValue = Number.parseFloat(rawCellValue ?? "");
        const filterValue = Number.parseFloat(condition.value);

        if (!Number.isFinite(cellValue) || !Number.isFinite(filterValue)) return false;

        return matchesOperator(cellValue, condition.operator, filterValue);
      });

      return filterState.logic === "AND" ? results.every(Boolean) : results.some(Boolean);
    });
  }, [rows, filterState.conditions, filterState.logic]);

  return {
    filterState,
    addCondition,
    removeCondition,
    updateCondition,
    setLogic,
    setActive,
    reset,
    matchingRows,
    matchCount: matchingRows.length,
  };
}
