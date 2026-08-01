import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type {
  ConflictCheckInput,
  CreateEntryInput,
  CreateRoomAvailabilityInput,
  CreateStudentGroupInput,
  CreateTeacherAvailabilityInput,
  GenerateVersionInput,
  GenerateFacultyScheduleInput,
  SubmitChangeRequestInput,
  UpdateEntryInput,
  UpdateStudentGroupInput,
} from "@tapizlabs/sdk/timetable";

export const ttKeys = {
  versions:        ()               => ["timetable", "versions"] as const,
  entries:         (versionId: number) => ["timetable", "entries", versionId] as const,
  history:         (versionId: number) => ["timetable", "history", versionId] as const,
  myTimetable:     (studyProgramId: number, semester: number, academicYear: string) =>
    ["timetable", "my-timetable", studyProgramId, semester, academicYear] as const,
  myTimetableForYear: (academicYear: string) => ["timetable", "my-timetable-current-year", academicYear] as const,
  myChangeRequests: ()               => ["timetable", "my-change-requests"] as const,
  pendingChangeRequests: ()          => ["timetable", "pending-change-requests"] as const,
  studentGroups:   ()               => ["timetable", "student-groups"] as const,
  teacherAvailability: (assistantId: number) => ["timetable", "teacher-availability", assistantId] as const,
  roomAvailability: (roomId: number) => ["timetable", "room-availability", roomId] as const,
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

export function useGenerateFacultySchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: GenerateFacultyScheduleInput) => timetableService.generateFacultySchedule(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ttKeys.versions() }),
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

/** Zero-click default: this assistant's entries across every published version in the faculty for one academic year, no program/semester picking needed. */
export function useMyTimetableForYear(academicYear: string) {
  return useQuery({
    queryKey: ttKeys.myTimetableForYear(academicYear),
    queryFn:  () => timetableService.myTimetableForYear(academicYear),
    enabled:  academicYear.length > 0,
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

// ── Locking ────────────────────────────────────────────────────────────────

export function useLockTimetableEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: number) => timetableService.lockEntry(entryId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timetable", "entries"] }),
  });
}

export function useUnlockTimetableEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entryId: number) => timetableService.unlockEntry(entryId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timetable", "entries"] }),
  });
}

export function useCheckEntryConflicts() {
  return useMutation({
    mutationFn: ({ entryId, data }: { entryId: number; data: ConflictCheckInput }) =>
      timetableService.checkEntryConflicts(entryId, data),
  });
}

// ── Student groups ───────────────────────────────────────────────────────────

export function useStudentGroups() {
  return useQuery({
    queryKey: ttKeys.studentGroups(),
    queryFn:  () => timetableService.listStudentGroups(),
  });
}

export function useCreateStudentGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateStudentGroupInput) => timetableService.createStudentGroup(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.studentGroups() }),
  });
}

export function useUpdateStudentGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, data }: { groupId: number; data: UpdateStudentGroupInput }) =>
      timetableService.updateStudentGroup(groupId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ttKeys.studentGroups() }),
  });
}

export function useDeleteStudentGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (groupId: number) => timetableService.deleteStudentGroup(groupId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ttKeys.studentGroups() }),
  });
}

// ── Teacher / room availability ──────────────────────────────────────────────

export function useTeacherAvailability(assistantId: number) {
  return useQuery({
    queryKey: ttKeys.teacherAvailability(assistantId),
    queryFn:  () => timetableService.listTeacherAvailability(assistantId),
    enabled:  assistantId > 0,
  });
}

export function useCreateTeacherAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTeacherAvailabilityInput) => timetableService.createTeacherAvailability(data),
    onSuccess: (_res, variables) => qc.invalidateQueries({ queryKey: ttKeys.teacherAvailability(variables.assistantId) }),
  });
}

export function useDeleteTeacherAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ assistantId, availabilityId }: { assistantId: number; availabilityId: number }) =>
      timetableService.deleteTeacherAvailability(assistantId, availabilityId),
    onSuccess: (_res, variables) => qc.invalidateQueries({ queryKey: ttKeys.teacherAvailability(variables.assistantId) }),
  });
}

export function useRoomAvailability(roomId: number) {
  return useQuery({
    queryKey: ttKeys.roomAvailability(roomId),
    queryFn:  () => timetableService.listRoomAvailability(roomId),
    enabled:  roomId > 0,
  });
}

export function useCreateRoomAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateRoomAvailabilityInput) => timetableService.createRoomAvailability(data),
    onSuccess: (_res, variables) => qc.invalidateQueries({ queryKey: ttKeys.roomAvailability(variables.roomId) }),
  });
}

export function useDeleteRoomAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, availabilityId }: { roomId: number; availabilityId: number }) =>
      timetableService.deleteRoomAvailability(roomId, availabilityId),
    onSuccess: (_res, variables) => qc.invalidateQueries({ queryKey: ttKeys.roomAvailability(variables.roomId) }),
  });
}
