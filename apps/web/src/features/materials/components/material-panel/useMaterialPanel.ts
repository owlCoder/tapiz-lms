import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { materialService } from "@tapizlabs/sdk/materials";
import { qk } from "../../../../shared/queryKeys";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useToast } from "../../../../shared/hooks/useToast";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { MaterialDetailDto } from "../../models/MaterialDetailDto";
import { groupByFolder, sortFolders } from "../utils/materialGrouping";

/** The materials of one subject and what a teacher can do with them. */
export function useMaterialPanel(subjectId: number) {
  const { t } = useNamespace("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const queryClient = useQueryClient();
  const listKey = qk.materialsGrouped(subjectId);
  const [openingId, setOpeningId] = useState<number | null>(null);
  /** `"new"` for a new material, a material to change it, `null` when closed. */
  const [editing, setEditing] = useState<MaterialDetailDto | "new" | null>(null);

  const { data: materials = [], isLoading } = useQuery({
    queryKey: listKey,
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((response) => response.data),
    staleTime: 2 * 60 * 1000,
  });

  const grouped = useMemo(() => groupByFolder(materials), [materials]);
  const folders = useMemo(() => sortFolders([...grouped.keys()]), [grouped]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: listKey });
  const fail = (error: unknown) => showToast(resolveApiError(error, t("materialsPage.actionError")), false);

  const remove = useMutation({ mutationFn: (id: number) => materialService.delete(id), onSuccess: refresh, onError: fail });
  const reorder = useMutation({ mutationFn: (ids: number[]) => materialService.reorder(ids), onSuccess: refresh, onError: fail });

  const openEditor = async (id: number) => {
    setOpeningId(id);
    try {
      const response = await materialService.get(id);
      setEditing(response.data);
    } catch (error) {
      fail(error);
    } finally {
      setOpeningId(null);
    }
  };

  return {
    materials,
    isLoading,
    grouped,
    folders,
    listKey,
    openingId,
    editing,
    openEditor,
    openNew: () => setEditing("new"),
    closeEditor: () => setEditing(null),
    saved: () => {
      setEditing(null);
      void refresh();
    },
    remove,
    reorder,
  };
}
