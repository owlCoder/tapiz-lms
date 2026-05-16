import { AvailableStudentFilters } from "../types/studentFilters";

// Centralised React Query key factory for all data domains.
export const qk = {
  students:          ()               => ["students"]                         as const,
  studentMe:         ()               => ["students", "me"]                   as const,
  subjects:          ()               => ["subjects"]                         as const,
  subjectsMy:        ()               => ["subjects", "my"]                   as const,
  subjectsMyInactive:()               => ["subjects", "my", "inactive"]       as const,
  subjectsEnrolled:  ()               => ["subjects", "enrolled"]             as const,
  subjectsBrowsable: ()               => ["subjects", "browsable"]            as const,
  subjectStudents:   (id: number)     => ["subjects", id, "students"]         as const,
  subjectAssistants: (id: number)     => ["subjects", id, "assistants"]       as const,
  sessions:          (sid: number)    => ["sessions", sid]                    as const,
  sessionsActive:    (sid: number)    => ["sessions", sid, "active"]          as const,
  attendances:       (sid: number)    => ["attendances", sid]                 as const,
  attendanceStats:   (sid: number)    => ["attendances", sid, "stats"]        as const,
  attendanceMatrix:  (sid: number)    => ["attendances", sid, "matrix"]       as const,
  attendanceMy:      (sid: number)    => ["attendances", "my", sid]           as const,
  attendanceStudentStats: (sid: number, page: number, limit: number, search: string | undefined, sortKey: string, sortDir: string, threshold: number) =>
    ["attendances", sid, "student-stats", page, limit, search, sortKey, sortDir, threshold] as const,
  sheets:            (sid: number)    => ["sheets", sid]                      as const,
  sheet:             (id: number)     => ["sheet", id]                        as const,
  forms:             ()               => ["forms"]                            as const,
  form:              (id: number)     => ["forms", id]                        as const,
  formResponses:     (id: number)     => ["forms", id, "responses"]           as const,
  formPublic:        (token: string)  => ["forms", "public", token]           as const,
  postsBySubject:    (id: number, page = 1, limit = 10) => ["posts", "subject", id, page, limit] as const,
  post:              (id: number)      => ["posts", id]                        as const,
  materialsBySubject:(id: number, page = 1, limit = 10) => ["materials", "subject", id, page, limit] as const,
  materialsGrouped:  (id: number)      => ["materials", "subject", id, "grouped"] as const,
  material:          (id: number)      => ["materials", id]                    as const,
  // Knowledge — theoretical
  questionBanks:     (subjectId: number) => ["knowledge", "banks", subjectId]           as const,
  questionBank:      (bankId: number)    => ["knowledge", "banks", "detail", bankId]    as const,
  quizzes:           (subjectId: number) => ["knowledge", "quizzes", subjectId]         as const,
  quiz:              (quizId: number)    => ["knowledge", "quizzes", "detail", quizId]  as const,
  quizResults:       (quizId: number)    => ["knowledge", "quizzes", quizId, "results"] as const,
  quizAttemptResult: (attemptId: number) => ["knowledge", "attempts", attemptId, "result"] as const,
  // Knowledge — practical
  practicalActivities:  (subjectId: number)   => ["knowledge", "practical", subjectId]             as const,
  practicalActivity:    (activityId: number)  => ["knowledge", "practical", "detail", activityId]  as const,
  practicalSubmissions: (activityId: number)  => ["knowledge", "practical", activityId, "submissions"] as const,
  mySubmission:         (activityId: number)  => ["knowledge", "practical", activityId, "my-submission"] as const,
  notifications:     ()               => ["notifications"]                    as const,
  notifUnread:       ()               => ["notifications", "unread"]          as const,
  reportWeekly:      ()               => ["reports", "weekly"]                as const,
  reportMonthly:     ()               => ["reports", "monthly"]               as const,
  health:            ()               => ["health"]                           as const,
  allAssistants:     ()               => ["assistants", "all"]                as const,
  assistantProfile:  ()               => ["profile", "assistant"]             as const,
  studentProfile:    ()               => ["profile", "student"]               as const,
  availableStudents: (subjectId: number, page: number, limit: number, filters: AvailableStudentFilters) => ["available-students", subjectId, page, limit, filters] as const,
};

export const studentScoreQk = {
  subjects: () => ["student-score", "subjects"] as const,
  sheet: (id: number) => ["student-score", "sheet", id] as const,
};
