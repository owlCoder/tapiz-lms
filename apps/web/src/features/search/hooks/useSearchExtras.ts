import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { qk } from "../../../shared/queryKeys";
import type { Subject } from "../../../shared/models/Subject";
import type { SearchResult } from "./useSearch";
import { assistantRoutes } from "../../../app/routing/routeCatalog";

export function useSearchExtras(query: string): SearchResult[] {
  const qc = useQueryClient();

  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return [];

    const results: SearchResult[] = [];

    const subjectCaches = qc.getQueriesData<Subject[]>({ queryKey: qk.subjectsMy() });
    for (const [, data] of subjectCaches) {
      if (!data) continue;
      for (const s of data) {
        if (s.name.toLowerCase().includes(q)) {
          results.push({
            label: s.name,
            to: assistantRoutes.courses,
            group: "Predmeti",
          });
        }
      }
    }

    return results.slice(0, 5);
  }, [query, qc]);
}
