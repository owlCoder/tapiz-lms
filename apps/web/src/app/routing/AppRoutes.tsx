import { type ReactNode, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HomeRedirect } from "./HomeRedirect";
import { ProtectedPageRoute } from "./ProtectedPageRoute";
import { ProtectedLayoutRoute } from "./ProtectedLayoutRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import {
  assistantHomeRoute,
  assistantRouteSegments,
  legacyAssistantBaseRoute,
  legacyAssistantRouteRedirects,
} from "./routeCatalog";
import {
  AbsencesReportPage,
  AdminAssistantsPage,
  AdminDashboardPage,
  AdminInstitutionsPage,
  AdminFacultyManagersPage,
  AdminNewsPage,
  AdminLicensesPage,
  AdminApiKeysPage,
  ApiLifecyclePage,
  DataQualityPage,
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

function LegacyRouteRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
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

      <Route element={<ProtectedLayoutRoute requiredRole="assistant" />}>
        <Route path={assistantHomeRoute} element={<AssistantDashboard />} />
        <Route path={assistantRouteSegments.settings} element={<SettingsPage />} />
        <Route path={assistantRouteSegments.students} element={<StudentsPage />} />
        <Route path={assistantRouteSegments.studentActivity} element={<StudentTrendPage />} />
        <Route path={assistantRouteSegments.courses} element={<SubjectsPage />} />
        <Route path={assistantRouteSegments.sessions} element={<SessionsPage />} />
        <Route path={assistantRouteSegments.attendanceCalendar} element={<CalendarPage />} />
        <Route path={assistantRouteSegments.attendance} element={<AttendancesPage />} />
        <Route path={assistantRouteSegments.analytics} element={<AnalyticsPage />} />
        <Route path={assistantRouteSegments.analyticsComparison} element={<SubjectComparisonPage />} />
        <Route path={assistantRouteSegments.attendanceComparison} element={<SessionComparisonPage />} />
        <Route path={assistantRouteSegments.scoresheets} element={<ScoreSheetsPage />} />
        <Route path={assistantRouteSegments.attendanceQrCode} element={<QRPage />} />
        <Route path={assistantRouteSegments.attendanceScanner} element={<ScanStudentsPage />} />
        <Route path={assistantRouteSegments.forms} element={<FormsPage />} />
        <Route path={assistantRouteSegments.absenceReports} element={<AbsencesReportPage />} />
        <Route path={assistantRouteSegments.analyticsReports} element={<ReportsPage />} />
        <Route path={assistantRouteSegments.announcements} element={<PostsPage />} />
        <Route path={assistantRouteSegments.materials} element={<MaterialsPage />} />
        <Route path={assistantRouteSegments.docs} element={<DocumentsPage />} />
        <Route path={assistantRouteSegments.decks} element={<SlidesPage />} />
        <Route path={assistantRouteSegments.officeHours} element={<OfficeHoursPage />} />
        <Route path={assistantRouteSegments.resourceBookings} element={<ResourceBookingPage />} />
        <Route path={assistantRouteSegments.timetable} element={<MyTimetablePage />} />
        <Route path={assistantRouteSegments.exams} element={<ExamsPage />} />
        <Route path={assistantRouteSegments.teams} element={<TeamsPage />} />
        <Route path={assistantRouteSegments.syllabus} element={<SyllabusPage />} />
        <Route path={assistantRouteSegments.assessments} element={<KnowledgePage />} />
        <Route path={assistantRouteSegments.assessmentGrading} element={<GradingQueuePage />} />
        <Route path={assistantRouteSegments.tasks} element={<TodosPage />} />
        <Route path={assistantRouteSegments.mail} element={<MailPage />} />
      </Route>

      <Route path={legacyAssistantBaseRoute} element={<ProtectedLayoutRoute requiredRole="assistant" />}>
        <Route index element={<LegacyRouteRedirect to={assistantHomeRoute} />} />
        {legacyAssistantRouteRedirects.map(([from, to]) => (
          <Route key={from} path={from} element={<LegacyRouteRedirect to={to} />} />
        ))}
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
        <Route path="api-lifecycle" element={<ApiLifecyclePage />} />
        <Route path="data-quality" element={<DataQualityPage />} />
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
        <Route path="api-lifecycle" element={<ApiLifecyclePage />} />
        <Route path="data-quality" element={<DataQualityPage />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
