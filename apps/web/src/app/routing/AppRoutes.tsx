import { type ReactNode, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { HomeRedirect } from "./HomeRedirect";
import { ProtectedPageRoute } from "./ProtectedPageRoute";
import { ProtectedLayoutRoute } from "./ProtectedLayoutRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import {
  AbsencesReportPage,
  AdminAssistantsPage,
  AdminDashboardPage,
  AdminInstitutionsPage,
  AdminFacultyManagersPage,
  AdminNewsPage,
  AdminLicensesPage,
  AdminApiKeysPage,
  AdminPlansPage,
  AdminBillingPage,
  AdminBillingUsagePage,
  AdminAuditPage,
  AdminStorageQuotasPage,
  AdminStorageFileTypesPage,
  AdminStorageStatisticsPage,
  AdminStorageAuditPage,
  AdminStorageProviderPage,
  AdminStudentsPage,
  AnalyticsPage,
  AssistantDashboard,
  AttendancesPage,
  CalendarPage,
  ChangelogPage,
  FMDepartmentsPage,
  FMDepartmentUsagePage,
  FMCostDashboardPage,
  FMAssistantsPage,
  FMDashboardPage,
  FMStudentsPage,
  FMStudyProgramsPage,
  FMTimetablePage,
  ForbiddenPage,
  ServerErrorPage,
  ForgotPasswordPage,
  FormsPage,
  MyTimetablePage,
  GradesPage,
  TranscriptPage,
  FlashcardsPage,
  KnowledgePage,
  GradingQueuePage,
  DocumentsPage,
  SlidesPage,
  IntegrationPage,
  LandingPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
  LoginPage,
  MailPage,
  MaterialsPage,
  MyQrPage,
  OfficeHoursPage,
  ResourceBookingPage,
  FMResourcesPage,
  ExamsPage,
  TeamsPage,
  SyllabusPage,
  NewsPage,
  NotFoundPage,
  OAuthAuthorizePage,
  PostsPage,
  PublicFormPage,
  PublicFormResultsPage,
  PublicMaterialPage,
  PublicFlashcardSetPage,
  ProductTourPage,
  QrConfirmPage,
  QRPage,
  QuizAttemptPage,
  RegisterPage,
  ReportsPage,
  ResetPasswordPage,
  ScanPage,
  ScanStudentsPage,
  ScoreSheetsPage,
  SessionComparisonPage,
  SessionsPage,
  StatusPage,
  StudentCalendarPage,
  StudentAgendaPage,
  StudentDashboard,
  StudentTrendPage,
  StudentsPage,
  SubjectComparisonPage,
  SubjectsPage,
  TodosPage,
  FMAuditPage,
  FMLicensePage,
  SettingsPage,
} from "./pages";

function protectedElement(requiredRole: "student" | "assistant" | "super_admin" | "faculty_manager", element: ReactNode) {
  return (
    <ProtectedPageRoute requiredRole={requiredRole}>{element}</ProtectedPageRoute>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Suspense fallback={null}><LandingPage /></Suspense>} />
      <Route path="/integration" element={<Suspense fallback={null}><IntegrationPage /></Suspense>} />
      <Route path="/product-tour" element={<Suspense fallback={null}><ProductTourPage /></Suspense>} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms-of-service" element={<TermsOfServicePage />} />
      <Route path="/home" element={<HomeRedirect />} />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicOnlyRoute>
            <ForgotPasswordPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicOnlyRoute>
            <ResetPasswordPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/qr-confirm" element={<QrConfirmPage />} />
      <Route path="/oauth/authorize" element={<OAuthAuthorizePage />} />
      <Route path="/forms/:token" element={<PublicFormPage />} />
      <Route path="/forms/:token/results" element={<PublicFormResultsPage />} />
      <Route path="/public/materials/:token" element={<PublicMaterialPage />} />
      <Route path="/public/flashcard-sets/:token" element={<PublicFlashcardSetPage />} />
      <Route path="/status" element={<StatusPage />} />
      <Route path="/changelog" element={<ChangelogPage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/news/:id" element={<NewsPage />} />

      <Route path="/dashboard" element={<ProtectedLayoutRoute requiredRole="student" />}>
        <Route index element={<StudentDashboard />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="scan" element={<ScanPage />} />
        <Route path="my-qr" element={<MyQrPage />} />
        <Route path="grades" element={<GradesPage />} />
        <Route path="transcript" element={<TranscriptPage />} />
        <Route path="flashcards" element={<FlashcardsPage />} />
        <Route path="calendar" element={<StudentCalendarPage />} />
        <Route path="agenda" element={<StudentAgendaPage />} />
        <Route path="mail" element={<MailPage />} />
      </Route>
      <Route path="/dashboard/quiz/:quizId" element={protectedElement("student", <QuizAttemptPage />)} />

      <Route path="/assistant" element={<ProtectedLayoutRoute requiredRole="assistant" />}>
        <Route index element={<AssistantDashboard />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="subjects" element={<SubjectsPage />} />
        <Route path="sessions" element={<SessionsPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="attendances" element={<AttendancesPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="analytics/compare" element={<SubjectComparisonPage />} />
        <Route path="sessions/compare" element={<SessionComparisonPage />} />
        <Route path="students/trend" element={<StudentTrendPage />} />
        <Route path="score-sheets" element={<ScoreSheetsPage />} />
        <Route path="qr" element={<QRPage />} />
        <Route path="scan-students" element={<ScanStudentsPage />} />
        <Route path="forms" element={<FormsPage />} />
        <Route path="absences" element={<AbsencesReportPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="posts" element={<PostsPage />} />
        <Route path="materials" element={<MaterialsPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="slides" element={<SlidesPage />} />
        <Route path="office-hours" element={<OfficeHoursPage />} />
        <Route path="resource-booking" element={<ResourceBookingPage />} />
        <Route path="my-timetable" element={<MyTimetablePage />} />
        <Route path="exams" element={<ExamsPage />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="syllabus" element={<SyllabusPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="grading-queue" element={<GradingQueuePage />} />
        <Route path="todos" element={<TodosPage />} />
        <Route path="mail" element={<MailPage />} />
      </Route>

      <Route path="/super-admin" element={<ProtectedLayoutRoute requiredRole="super_admin" />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="institutions" element={<AdminInstitutionsPage />} />
        <Route path="assistants" element={<AdminAssistantsPage />} />
        <Route path="students" element={<AdminStudentsPage />} />
        <Route path="managers" element={<AdminFacultyManagersPage />} />
        <Route path="news" element={<AdminNewsPage />} />
        <Route path="audit" element={<AdminAuditPage />} />
        <Route path="licenses" element={<AdminLicensesPage />} />
        <Route path="api-keys" element={<AdminApiKeysPage />} />
        <Route path="plans" element={<AdminPlansPage />} />
        <Route path="billing" element={<AdminBillingPage />} />
        <Route path="billing/usage" element={<AdminBillingUsagePage />} />
        <Route path="storage/quotas" element={<AdminStorageQuotasPage />} />
        <Route path="storage/file-types" element={<AdminStorageFileTypesPage />} />
        <Route path="storage/statistics" element={<AdminStorageStatisticsPage />} />
        <Route path="storage/audit" element={<AdminStorageAuditPage />} />
        <Route path="storage/provider" element={<AdminStorageProviderPage />} />
      </Route>

      <Route path="/faculty-manager" element={<ProtectedLayoutRoute requiredRole="faculty_manager" />}>
        <Route index element={<FMDashboardPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="assistants" element={<FMAssistantsPage />} />
        <Route path="students" element={<FMStudentsPage />} />
        <Route path="departments" element={<FMDepartmentsPage />} />
        <Route path="department-usage" element={<FMDepartmentUsagePage />} />
        <Route path="cost-dashboard" element={<FMCostDashboardPage />} />
        <Route path="study-programs" element={<FMStudyProgramsPage />} />
        <Route path="resources" element={<FMResourcesPage />} />
        <Route path="resource-booking" element={<ResourceBookingPage />} />
        <Route path="timetable" element={<FMTimetablePage />} />
        <Route path="audit" element={<FMAuditPage />} />
        <Route path="license" element={<FMLicensePage />} />
        <Route path="api-keys" element={<AdminApiKeysPage />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
