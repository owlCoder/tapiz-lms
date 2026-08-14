const LEGACY_ASSISTANT_BASE = "/assistant";

export const assistantRouteSegments = {
  settings: "settings",
  tasks: "tasks",
  students: "students",
  studentActivity: "students/activity",
  courses: "courses",
  sessions: "sessions",
  attendanceCalendar: "attendance/calendar",
  attendance: "attendance",
  analytics: "analytics",
  analyticsComparison: "analytics/comparison",
  attendanceComparison: "attendance/comparison",
  scoresheets: "scoresheets",
  attendanceQrCode: "attendance/qr-code",
  attendanceScanner: "attendance/scanner",
  forms: "forms",
  absenceReports: "attendance/absences",
  analyticsReports: "analytics/reports",
  courseHealth: "analytics/course-health",
  announcements: "announcements",
  materials: "materials",
  docs: "docs",
  decks: "decks",
  officeHours: "office-hours",
  resourceBookings: "resource-bookings",
  timetable: "timetable",
  exams: "exams",
  teams: "teams",
  syllabus: "syllabus",
  coursePreview: "course-preview",
  courseDesign: "course-design",
  assessments: "assessments",
  assessmentGrading: "assessments/grading",
  mail: "mail",
} as const;

type AssistantRouteKey = keyof typeof assistantRouteSegments;

export const assistantRoutes = Object.fromEntries(
  Object.entries(assistantRouteSegments).map(([key, segment]) => [
    key,
    `/${segment}`,
  ]),
) as Record<AssistantRouteKey, string>;

export const assistantHomeRoute = "/overview";
export const legacyAssistantBaseRoute = LEGACY_ASSISTANT_BASE;

/** Role-neutral routes used by institution administrators. The page behind a
 * route is selected from the authenticated role, so URLs describe the
 * product area instead of exposing the role name.
 */
export const adminRoutes = {
  home: assistantHomeRoute,
  settings: "/settings",
  institutions: "/institutions",
  assistants: "/assistants",
  students: "/students",
  managers: "/managers",
  announcements: "/announcements",
  audit: "/audit",
  licenses: "/licenses",
  apiKeys: "/api-keys",
  apiLifecycle: "/api-lifecycle",
  dataQuality: "/data-quality",
  integrationCatalog: "/integrations/catalog",
  plans: "/plans",
  billing: "/billing",
  billingUsage: "/billing/usage",
  storageQuotas: "/storage/quotas",
  storageFileTypes: "/storage/file-types",
  storageStatistics: "/storage/statistics",
  storageAudit: "/storage/audit",
  storageProvider: "/storage/provider",
} as const;

export const facultyManagerRoutes = {
  home: assistantHomeRoute,
  settings: "/settings",
  assistants: "/assistants",
  students: "/students",
  departments: "/departments",
  departmentUsage: "/department-usage",
  costs: "/costs",
  studyPrograms: "/study-programs",
  resources: "/resources",
  resourceBooking: "/resource-booking",
  timetable: "/timetable",
  audit: "/audit",
  license: "/license",
  apiKeys: "/api-keys",
  apiLifecycle: "/api-lifecycle",
  dataQuality: "/data-quality",
  integrationCatalog: "/integrations/catalog",
  academicCalendar: "/academic-calendar",
} as const;

/**
 * Previous public URLs remain available so saved links and notifications do not break.
 * All new navigation should use assistantRoutes instead.
 */
const previousCanonicalRoutes = Object.entries(assistantRouteSegments).map(
  ([key, segment]) => [segment, assistantRoutes[key as AssistantRouteKey]] as const,
);

export const legacyAssistantRouteRedirects = [
  ...previousCanonicalRoutes,
  ["todos", assistantRoutes.tasks],
  ["students/trend", assistantRoutes.studentActivity],
  ["subjects", assistantRoutes.courses],
  ["calendar", assistantRoutes.attendanceCalendar],
  ["attendances", assistantRoutes.attendance],
  ["analytics/compare", assistantRoutes.analyticsComparison],
  ["sessions/compare", assistantRoutes.attendanceComparison],
  ["score-sheets", assistantRoutes.scoresheets],
  ["qr", assistantRoutes.attendanceQrCode],
  ["scan-students", assistantRoutes.attendanceScanner],
  ["absences", assistantRoutes.absenceReports],
  ["reports", assistantRoutes.analyticsReports],
  ["posts", assistantRoutes.announcements],
  ["documents", assistantRoutes.docs],
  ["slides", assistantRoutes.decks],
  ["resource-booking", assistantRoutes.resourceBookings],
  ["my-timetable", assistantRoutes.timetable],
  ["knowledge", assistantRoutes.assessments],
  ["grading-queue", assistantRoutes.assessmentGrading],
  ["course-sandbox", assistantRoutes.coursePreview],
] as const;
