// Barrel re-exporting all domain query hooks and the query key factory.
export { qk } from "./queryKeys";

export {
  useStudents,
  useStudentMe,
  useUpdateStudent,
  useCreateStudent,
  useResetStudentPassword,
} from "./students/useStudentQueries";

export {
  useMySubjects,
  useInactiveSubjects,
  useEnrolledSubjects,
  useSubjectStudents,
  useSubjectAssistants,
  useAllAssistants,
  useActivateSubject,
  useDeactivateSubject,
  useEnrollStudent,
  useUnenrollStudent,
  useAddAssistant,
  useRemoveAssistant
} from "./subjects/useSubjectQueries";

export { useSessions, useStudentSessions, useActiveSessions } from "./sessions/useSessionQueries";

export {
  useAttendances,
  useAttendanceStats,
  useAttendanceMatrix,
  useMyAttendance,
} from "./attendance/useAttendanceQueries";

export {
  useSheets,
  useSheet,
  useStudentScoreSubjects,
  useStudentSheetView,
} from "./sheets/useSheetQueries";

export type { StudentSubjectWithSheets } from "./sheets/useSheetQueries";

export { useForms } from "../features/forms/hooks/useFormQueries";

export {
  useNotifications,
  useUnreadCount,
} from "./notifications/useNotificationQueries";

export { useAssistantProfile, useStudentProfile, useUpdateStudentProfile, useUpdateAssistantProfile } from "./profile/useProfileQueries";
