// Resolves a team's linked scoresheet column to per-member rows and exposes a grade setter, so
// members can be graded from the team without opening the full scoresheet grid.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { useScoreColumnOptions } from "../../scoresheet";
import { qk } from "../../../shared/queryKeys";

export function useTeamGrading(subjectId: number, scoreColumnId: number | null) {
  const qc = useQueryClient();
  const { scoreColumns, loading: loadingColumns } = useScoreColumnOptions(subjectId);
  const column = scoreColumns.find((c) => c.id === scoreColumnId) ?? null;
  const sheetId = column?.sheetId ?? null;

  const { data: sheet, isLoading: loadingSheet } = useQuery({
    queryKey: qk.sheet(sheetId!),
    queryFn: () => scoreSheetService.get(sheetId!).then((r) => r.data),
    enabled: sheetId !== null,
  });

  const rowByStudentId = useMemo(() => {
    const map = new Map<number, { rowId: number; value: string }>();
    if (!sheet || !scoreColumnId) return map;
    for (const row of sheet.rows) {
      if (row.studentId == null) continue;
      map.set(row.studentId, { rowId: row.id, value: row.computedCells[scoreColumnId] ?? "" });
    }
    return map;
  }, [sheet, scoreColumnId]);

  const refresh = () => {
    if (sheetId) void qc.invalidateQueries({ queryKey: qk.sheet(sheetId) });
  };

  const prepareRows = useMutation({
    mutationFn: () => scoreSheetService.importStudents(sheetId!),
    onSuccess: refresh,
  });

  const setGrade = useMutation({
    mutationFn: ({ studentId, value }: { studentId: number; value: string }) => {
      const row = rowByStudentId.get(studentId);
      if (!row || !scoreColumnId) throw new Error("No score sheet row for this student yet");
      return scoreSheetService.setCell(row.rowId, scoreColumnId, value);
    },
    onSuccess: refresh,
  });

  return {
    /** The linked column; `null` when there is none or it no longer exists. */
    column,
    loading: loadingColumns || loadingSheet,
    rowByStudentId,
    prepareRows,
    setGrade,
  };
}
