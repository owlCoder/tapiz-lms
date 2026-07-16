// Resolves a team's linked scoresheet column to per-member rows and exposes an inline grade
// setter, so a team's members can be graded directly from the team card without opening the
// full scoresheet grid.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { useScoreColumnOptions } from "../../scoresheet";
import { qk } from "../../../shared/queryKeys";

export function useTeamGrading(subjectId: number, scoreColumnId: number | null) {
  const qc = useQueryClient();
  const { scoreColumns } = useScoreColumnOptions(scoreColumnId ? subjectId : null);
  const sheetId = scoreColumns.find((c) => c.id === scoreColumnId)?.sheetId ?? null;

  const { data: sheet } = useQuery({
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

  const prepareRows = useMutation({
    mutationFn: () => scoreSheetService.importStudents(sheetId!),
    onSuccess: () => {
      if (sheetId) qc.invalidateQueries({ queryKey: qk.sheet(sheetId) });
    },
  });

  const setGrade = useMutation({
    mutationFn: ({ studentId, value }: { studentId: number; value: string }) => {
      const row = rowByStudentId.get(studentId);
      if (!row || !scoreColumnId) throw new Error("No score sheet row for this student yet");
      return scoreSheetService.setCell(row.rowId, scoreColumnId, value);
    },
    onSuccess: () => {
      if (sheetId) qc.invalidateQueries({ queryKey: qk.sheet(sheetId) });
    },
  });

  return {
    sheetName: sheet?.name ?? null,
    rowByStudentId,
    prepareRows,
    setGrade,
  };
}
