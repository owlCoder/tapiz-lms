// Barrel re-exporting all domain query hooks and the query key factory.
export { qk, studentScoreQk } from "./queryKeys";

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
  useAllSubjects,
  useEnrolledSubjects,
  useSubjectStudents,
  useSubjectAssistants,
  useActivateSubject,
  useDeactivateSubject,
  useEnrollStudent,
  useUnenrollStudent,
  useAddAssistant, 
  useRemoveAssistant
} from "./subjects/useSubjectQueries";

export { useSessions, useActiveSessions } from "./sessions/useSessionQueries";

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

export type {
  StudentSubjectWithSheets,
  StudentSheetView,
} from "./sheets/useSheetQueries";

export {
  useForms,
  useForm,
  useFormResponses,
  usePublicForm,
} from "./forms/useFormQueries";

export {
  useNotifications,
  useUnreadCount,
} from "./notifications/useNotificationQueries";

export { useWeeklyReport, useMonthlyReport } from "./reports/useReportQueries";

export { useAssistantProfile, useStudentProfile, useUpdateStudentProfile, useUpdateAssistantProfile } from "./profile/useProfileQueries";
