import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import { localDatetimeToIso } from "../../../../../utils/date";
import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";
import type { ActivityFormMode, ActivityFormState } from "./types";
import { emptyActivityForm, formFromDetail, toActivityPayload } from "./utils";

interface UsePracticalActivityListManagerParams {
  subjectId: number;
  initialActivityId?: number | null;
}

export function usePracticalActivityListManager({ subjectId, initialActivityId }: UsePracticalActivityListManagerParams) {
  const queryClient = useQueryClient();

  // Deep-link target is applied once, from the lazy initializer, since it's only meaningful on
  // first mount (arriving from the grading queue) — not synced via an effect.
  const [selectedId, setSelectedId] = useState<number | null>(() => initialActivityId ?? null);
  // Set alongside selectedId when a row's "Grade" quick-action is clicked, so the detail view
  // skips straight to the submissions panel instead of requiring a second "Open" click.
  const [autoOpenSubmissionsId, setAutoOpenSubmissionsId] = useState<number | null>(
    () => initialActivityId ?? null,
  );
  const [formMode, setFormMode] = useState<ActivityFormMode | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ActivityFormState>(emptyActivityForm());
  const [confirmDelete, setConfirmDelete] = useState<PracticalActivitySummaryDto | null>(null);

  const { data: activities = [], isLoading } = useQuery({
    queryKey: qk.practicalActivities(subjectId),
    queryFn: () => practicalService.list(subjectId).then((response) => response.data),
  });

  const createMutation = useMutation({
    mutationFn: (state: ActivityFormState) =>
      practicalService.create(subjectId, {
        ...toActivityPayload(state),
        visibleFrom: localDatetimeToIso(state.visibleFrom) ?? undefined,
        uploadsOpenAt: localDatetimeToIso(state.uploadsOpenAt) ?? undefined,
        uploadsCloseAt: localDatetimeToIso(state.uploadsCloseAt) ?? undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      setFormMode(null);
      setForm(emptyActivityForm());
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ activityId, state }: { activityId: number; state: ActivityFormState }) =>
      practicalService.update(activityId, toActivityPayload(state)),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      queryClient.invalidateQueries({ queryKey: qk.practicalActivity(vars.activityId) });
      setFormMode(null);
      setEditingId(null);
      setForm(emptyActivityForm());
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (activityId: number) => practicalService.delete(activityId),
    onSuccess: (_, activityId) => {
      queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      if (selectedId === activityId) setSelectedId(null);
      setConfirmDelete(null);
    },
  });

  const openGrading = (activityId: number) => {
    setSelectedId(activityId);
    setAutoOpenSubmissionsId(activityId);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyActivityForm());
    setFormMode("create");
  };

  const openEdit = async (activityId: number) => {
    setLoadingEditId(activityId);
    try {
      const detail = await practicalService.get(activityId).then((response) => response.data);
      setEditingId(activityId);
      setForm(formFromDetail(detail));
      setFormMode("edit");
    } finally {
      setLoadingEditId(null);
    }
  };

  const cancelForm = () => {
    setFormMode(null);
    setEditingId(null);
    setForm(emptyActivityForm());
  };

  const submitForm = () => {
    if (formMode === "edit" && editingId !== null) {
      updateMutation.mutate({ activityId: editingId, state: form });
      return;
    }

    createMutation.mutate(form);
  };

  return {
    activities,
    isLoading,
    selectedId,
    autoOpenSubmissionsId,
    formMode,
    loadingEditId,
    form,
    confirmDelete,
    isFormPending: createMutation.isPending || updateMutation.isPending,
    isDeletePending: deleteMutation.isPending,
    hasFormTitle: form.title.trim().length > 0,
    setSelectedId,
    setForm,
    setConfirmDelete,
    openCreate,
    openEdit,
    openGrading,
    cancelForm,
    submitForm,
    confirmDeleteActivity: () => {
      if (!confirmDelete) return;
      deleteMutation.mutate(confirmDelete.id);
    },
  };
}
