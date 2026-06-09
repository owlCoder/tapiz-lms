import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { materialService } from "@tapizlabs/sdk/resources/materials/materialService";
import { groupByFolder, sortFolders } from "./utils";

interface UseStudentMaterialViewManagerParams {
  subjectId: number;
}

export function useStudentMaterialViewManager({ subjectId }: UseStudentMaterialViewManagerParams) {
  const { data: allMaterials = [], isLoading } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((response) => response.data),
    placeholderData: (prev) => prev,
    staleTime: 2 * 60 * 1000,
  });

  const grouped = useMemo(() => groupByFolder(allMaterials), [allMaterials]);
  const sortedFolders = useMemo(() => sortFolders([...grouped.keys()]), [grouped]);

  return {
    allMaterials,
    isLoading,
    grouped,
    sortedFolders,
    isInitialLoading: isLoading && allMaterials.length === 0,
    isEmpty: allMaterials.length === 0,
  };
}
