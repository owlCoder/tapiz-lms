import { useQuery } from "@tanstack/react-query";
import { loadSheets } from "./loadSheets";

/** The score tables of one year, always read afresh: points decide what is carried over. */
export function useYearSheets(subjectId: number | null) {
  return useQuery({
    queryKey: ["subjects", subjectId, "year-sheets"],
    queryFn: () => loadSheets(subjectId!),
    enabled: subjectId !== null,
    staleTime: 0,
    gcTime: 0,
  });
}
