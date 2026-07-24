import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type {
  CreateEntryInput,
  GenerateVersionInput,
  SubmitChangeRequestInput,
  UpdateEntryInput,
} from "@tapizlabs/sdk/timetable";

export const ttKeys = {
  versions:        ()               => ["timetable", "versions"] as const,
  entries:         (versionId: number) => ["timetable", "entries", versionId] as const,
  history:         (versionId: number) => ["timetable", "history", versionId] as const,
  myTimetable:     (studyProgramId: number, semester: number, academicYear: string) =>
    ["timetable", "my-timetable", studyProgramId, semester, academicYear] as const,
  myChangeRequests: ()               => ["timetable", "my-change-requests"] as const,
  pendingChangeRequests: ()          => ["timetable", "pending-change-requests"] as const,
};

// ── Versions (faculty manager) ──────────────────────────────────────────────

export function useTimetableVersions() {
  return useQuery({
    queryKey: ttKeys.versions(),
    queryFn:  () => timetableService.listVersions(),
  });
}

export function useGenerateTimetableVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: GenerateVersionInput) => timetableService.generateVersion(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.versions() }),
  });
}

export function usePublishTimetableVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (versionId: number) => timetableService.publishVersion(versionId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.versions() }),
  });
}

export function useDeleteTimetableVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (versionId: number) => timetableService.deleteVersion(versionId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.versions() }),
  });
}

export function useTimetableHistory(versionId: number) {
  return useQuery({
    queryKey: ttKeys.history(versionId),
    queryFn:  () => timetableService.getVersionHistory(versionId),
    enabled:  versionId > 0,
  });
}

// ── Entries (faculty manager CRUD within a version) ─────────────────────────

export function useTimetableEntries(versionId: number) {
  return useQuery({
    queryKey: ttKeys.entries(versionId),
    queryFn:  () => timetableService.listEntries(versionId),
    enabled:  versionId > 0,
  });
}

export function useCreateTimetableEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ versionId, data }: { versionId: number; data: CreateEntryInput }) =>
      timetableService.createEntry(versionId, data),
    onSuccess: (_res, variables) => qc.invalidateQueries({ queryKey: ttKeys.entries(variables.versionId) }),
  });
}

export function useUpdateTimetableEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, data }: { entryId: number; data: UpdateEntryInput }) =>
      timetableService.updateEntry(entryId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timetable", "entries"] }),
  });
}

export function useDeleteTimetableEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: number) => timetableService.deleteEntry(entryId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ["timetable", "entries"] }),
  });
}

// ── Personal (assistant) view ────────────────────────────────────────────────

export function useMyTimetable(studyProgramId: number, semester: number, academicYear: string) {
  return useQuery({
    queryKey: ttKeys.myTimetable(studyProgramId, semester, academicYear),
    queryFn:  () => timetableService.myTimetable(studyProgramId, semester, academicYear),
    enabled:  studyProgramId > 0 && semester > 0 && academicYear.length > 0,
  });
}

// ── Change requests ──────────────────────────────────────────────────────────

export function useSubmitChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: SubmitChangeRequestInput) => timetableService.submitChangeRequest(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.myChangeRequests() }),
  });
}

export function useMyChangeRequests() {
  return useQuery({
    queryKey: ttKeys.myChangeRequests(),
    queryFn:  () => timetableService.myChangeRequests(),
  });
}

export function usePendingChangeRequests() {
  return useQuery({
    queryKey: ttKeys.pendingChangeRequests(),
    queryFn:  () => timetableService.listPendingChangeRequests(),
  });
}

export function useApproveChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, decisionNote }: { requestId: number; decisionNote?: string }) =>
      timetableService.approveChangeRequest(requestId, decisionNote),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ttKeys.pendingChangeRequests() });
      qc.invalidateQueries({ queryKey: ["timetable", "entries"] });
    },
  });
}

export function useRejectChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, decisionNote }: { requestId: number; decisionNote?: string }) =>
      timetableService.rejectChangeRequest(requestId, decisionNote),
    onSuccess: () => qc.invalidateQueries({ queryKey: ttKeys.pendingChangeRequests() }),
  });
}
