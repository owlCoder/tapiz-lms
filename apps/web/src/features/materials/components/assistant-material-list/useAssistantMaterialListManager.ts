import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { materialService } from "@tapizlabs/sdk/materials";
import { getFolderSuggestions, groupByFolder, sortFolders } from "./utils";

interface UseAssistantMaterialListManagerParams {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function useAssistantMaterialListManager({ subjectId, createOpen, onCreateOpenChange }: UseAssistantMaterialListManagerParams) {
  const queryClient = useQueryClient();
  const [internalShowNew, setInternalShowNew] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const showNew = createOpen ?? internalShowNew;
  const setShowNew = onCreateOpenChange ?? setInternalShowNew;

  const invalidateKey = qk.materialsGrouped(subjectId);

  const { data: allMaterials = [], isLoading } = useQuery({
    queryKey: invalidateKey,
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((response) => response.data),
    placeholderData: (prev) => prev,
    staleTime: 2 * 60 * 1000,
  });

  const folderSuggestions = useMemo(() => getFolderSuggestions(allMaterials), [allMaterials]);
  const grouped = useMemo(() => groupByFolder(allMaterials), [allMaterials]);
  const sortedFolders = useMemo(() => sortFolders([...grouped.keys()]), [grouped]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => materialService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
      setDeleteId(null);
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: number[]) => materialService.reorder(orderedIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    },
  });

  return {
    allMaterials,
    isLoading,
    showNew,
    editingId,
    deleteId,
    grouped,
    sortedFolders,
    folderSuggestions,
    invalidateKey,
    deletePending: deleteMutation.isPending,
    listPending: isLoading && allMaterials.length === 0,
    isReordering: reorderMutation.isPending,
    setShowNew,
    setEditingId,
    setDeleteId,
    onCreateDone: () => {
      setShowNew(false);
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    },
    onDeleteConfirm: () => {
      if (deleteId == null) return;
      deleteMutation.mutate(deleteId);
    },
    onReorder: (_folder: string, orderedIds: number[]) => {
      reorderMutation.mutate(orderedIds);
    },
  };
}
