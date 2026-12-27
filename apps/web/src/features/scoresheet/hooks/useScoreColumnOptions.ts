// Flattens all number-type columns across a subject's score sheets into a flat pickable list,
// used by any feature that links its own entity to a score sheet column (quizzes, teams).
import { useMemo } from "react";
import { useSheets } from "./useSheetQueries";

export interface ScoreColumnOption {
  id: number;
  name: string;
  maxPoints: number | null;
  sheetName: string;
  sheetId: number;
}

export function useScoreColumnOptions(subjectId: number | null) {
  const { data: sheets = [], isLoading: loading } = useSheets(subjectId);

  const scoreColumns = useMemo<ScoreColumnOption[]>(
    () =>
      sheets.flatMap((sheet) =>
        (sheet.columns ?? [])
          .filter((column) => column.type === "number")
          .map((column) => ({
            id: column.id,
            name: column.name,
            maxPoints: column.maxPoints ?? null,
            sheetName: sheet.name,
            sheetId: sheet.id,
          }))
      ),
    [sheets]
  );

  return { sheets, scoreColumns, loading };
}
