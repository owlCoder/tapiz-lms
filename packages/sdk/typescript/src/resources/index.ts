import { activityLogService } from "./activity-log";
import { adminService } from "./admin";
import { analyticsService } from "./analytics";
import { attendanceService, sessionService } from "./attendance";
import { auditService } from "./audit";
import { authService } from "./auth";
import { documentService, downloadDocumentPdf, folderService } from "./documents";
import { draftService } from "./drafts";
import { facultyAnalyticsService, facultyManagerService } from "./faculty-manager";
import { formService } from "./forms";
import { bulkGradeImportService } from "./grades";
import { bankService, practicalService, quizService } from "./knowledge";
import { licenseService } from "./license";
import { billingService } from "./billing";
import { mailboxService } from "./mailbox";
import { materialService } from "./materials";
import { newsService } from "./news";
import { notificationService } from "./notifications";
import { oauthService } from "./oauth";
import { officeHoursService } from "./office-hours";
import { planService } from "./plan";
import { postService } from "./posts";
import { reportService } from "./reports";
import { excelService, scoreSheetService, sheetVersionService } from "./score-sheets";
import { settingsService } from "./settings";
import { storageService } from "./storage";
import { studentService } from "./students";
import { subjectService } from "./subjects";
import { todoService } from "./todos";
import { examService } from "./exams";
import { teamService } from "./teams";
import { syllabusService } from "./syllabus";
import { agendaService } from "./agenda";
import { apiLifecycleService } from "./api-lifecycle";
import { dataQualityService } from "./data-quality";
import { coursePreviewService } from "./course-preview";
import { courseHealthService } from "./course-health";
import { courseDesignService } from "./course-design";
import { integrationCatalogService } from "./integration-catalog";
import { academicCalendarService } from "./academic-calendar";
import { contentLibraryService } from "./content-library";
import { releaseCalendarService } from "./release-calendar";

export * from "./activity-log";
export * from "./admin";
export * from "./analytics";
export * from "./attendance";
export * from "./audit";
export * from "./auth";
export * from "./documents";
export * from "./drafts";
export * from "./faculty-manager";
export * from "./forms";
export * from "./grades";
export * from "./knowledge";
export * from "./license";
export * from "./billing";
export * from "./mailbox";
export * from "./materials";
export * from "./news";
export * from "./notifications";
export * from "./oauth";
export * from "./office-hours";
export * from "./plan";
export * from "./posts";
export * from "./reports";
export * from "./score-sheets";
export * from "./storage";
export * from "./students";
export * from "./subjects";
export * from "./todos";
export * from "./exams";
export * from "./teams";
export * from "./syllabus";
export * from "./agenda";
export * from "./api-lifecycle";
export * from "./data-quality";
export * from "./course-preview";
export * from "./course-health";
export * from "./course-design";
export * from "./integration-catalog";
export * from "./academic-calendar";
export * from "./content-library";
export * from "./release-calendar";

export const resources = {
  activityLog: activityLogService,
  admin: adminService,
  analytics: analyticsService,
  attendance: attendanceService,
  sessions: sessionService,
  audit: auditService,
  auth: authService,
  documents: documentService,
  documentPdf: { downloadDocumentPdf },
  folders: folderService,
  drafts: draftService,
  facultyAnalytics: facultyAnalyticsService,
  facultyManager: facultyManagerService,
  forms: formService,
  grades: bulkGradeImportService,
  knowledge: { banks: bankService, quizzes: quizService, practical: practicalService },
  license: licenseService,
  billing: billingService,
  mailbox: mailboxService,
  materials: materialService,
  news: newsService,
  notifications: notificationService,
  oauth: oauthService,
  officeHours: officeHoursService,
  plan: planService,
  posts: postService,
  reports: reportService,
  excel: excelService,
  scoreSheets: scoreSheetService,
  scoreSheetVersions: sheetVersionService,
  settings: settingsService,
  storage: storageService,
  students: studentService,
  subjects: subjectService,
  todos: todoService,
  exams: examService,
  teams: teamService,
  syllabus: syllabusService,
  agenda: agendaService,
  apiLifecycle: apiLifecycleService,
  dataQuality: dataQualityService,
  coursePreview: coursePreviewService,
  courseHealth: courseHealthService,
  courseDesign: courseDesignService,
  integrationCatalog: integrationCatalogService,
  academicCalendar: academicCalendarService,
  contentLibrary: contentLibraryService,
  releaseCalendar: releaseCalendarService,
} as const;
