import { useQueries } from "@tanstack/react-query";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { summarizeSheet } from "../../grades";
import { useStudentScoreSubjects } from "../../scoresheet";
import { studentScoreQk } from "../../../shared/queryKeys";

export interface SubjectPoints {
  /** Points from the newest score sheet of the subject; null when they cannot be summed honestly. */
  sum: { earned: number; max: number } | null;
  hasSheet: boolean;
}

/** Points for every enrolled subject. Sheets whose total is a formula show no sum here. */
export function useSubjectPoints(subjectIds: number[]): SubjectPoints[] {
  const { data: groups = [] } = useStudentScoreSubjects();
  const newest = subjectIds.map((id) => {
    const sheets = groups.find((group) => group.subject.id === id)?.sheets ?? [];
    return [...sheets].sort((a, b) => b.academicYear.localeCompare(a.academicYear) || b.id - a.id)[0] ?? null;
  });
  const views = useQueries({
    queries: newest.map((sheet) => ({
      queryKey: studentScoreQk.sheet(sheet?.id ?? 0),
      queryFn: () => scoreSheetService.studentSheet(sheet!.id).then((response) => response.data),
      enabled: sheet !== null,
      staleTime: 2 * 60 * 1000,
    })),
  });

  return subjectIds.map((_, index) => {
    const view = views[index]?.data;
    const summary = view?.row ? summarizeSheet(view.columns, view.row.computedCells) : null;
    return { sum: summary ? { earned: summary.earned, max: summary.max } : null, hasSheet: newest[index] !== null };
  });
}
