import { type ReactNode, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HomeRedirect } from "./HomeRedirect";
import { ProtectedPageRoute } from "./ProtectedPageRoute";
import { ProtectedLayoutRoute } from "./ProtectedLayoutRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import {
  assistantHomeRoute,
  assistantRouteSegments,
  adminRoutes,
  facultyManagerRoutes,
  legacyAssistantBaseRoute,
  legacyAssistantRouteRedirects,
} from "./routeCatalog";
import { ContentLibraryLayoutRoute, RoleAwarePage, RoleNeutralLayoutRoute } from "./RoleNeutralRoutes";
import { BootLoadingScreen } from "../BootLoadingScreen";
import type { UserRole } from "../../types/UserRole";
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
  IntegrationCatalogPage,
  AcademicCalendarPage,
  ContentLibraryPage,
  AdminStudentsPage,
  AnalyticsPage,
  CourseHealthPage,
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
  CoursePreviewPage,
  CourseDesignPage,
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

function protectedElement(requiredRole: UserRole, element: ReactNode) {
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
      <Route path="/" element={<Suspense fallback={<BootLoadingScreen />}><LandingPage /></Suspense>} />
      <Route path="/integration" element={<Suspense fallback={<BootLoadingScreen />}><IntegrationPage /></Suspense>} />
      <Route path="/product-tour" element={<Suspense fallback={<BootLoadingScreen />}><ProductTourPage /></Suspense>} />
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
        <Route path="academic-calendar" element={<AcademicCalendarPage />} />
        <Route path="mail" element={<MailPage />} />
      </Route>
      <Route path="/dashboard/quiz/:quizId" element={protectedElement("student", <QuizAttemptPage />)} />

      {/* Canonical role-neutral URLs. Legacy role-prefixed URLs below redirect here. */}
      <Route element={<RoleNeutralLayoutRoute />}>
        <Route path="overview" element={<RoleAwarePage views={{
          assistant: <AssistantDashboard />,
          super_admin: <AdminDashboardPage />,
          faculty_manager: <FMDashboardPage />,
        }} />} />
        <Route path="settings" element={<RoleAwarePage views={{
          assistant: <SettingsPage />,
          super_admin: <SettingsPage />,
          faculty_manager: <SettingsPage />,
        }} />} />
        <Route path="students" element={<RoleAwarePage views={{
          assistant: <StudentsPage />,
          super_admin: <AdminStudentsPage />,
          faculty_manager: <FMStudentsPage />,
        }} />} />
        <Route path="assistants" element={<RoleAwarePage views={{
          super_admin: <AdminAssistantsPage />,
          faculty_manager: <FMAssistantsPage />,
        }} />} />
        <Route path="announcements" element={<RoleAwarePage views={{
          assistant: <PostsPage />,
          super_admin: <AdminNewsPage />,
        }} />} />
        <Route path="timetable" element={<RoleAwarePage views={{
          assistant: <MyTimetablePage />,
          faculty_manager: <FMTimetablePage />,
        }} />} />
        <Route path="audit" element={<RoleAwarePage views={{
          super_admin: <AdminAuditPage />,
          faculty_manager: <FMAuditPage />,
        }} />} />
        <Route path="api-keys" element={<RoleAwarePage views={{
          super_admin: <AdminApiKeysPage />,
          faculty_manager: <AdminApiKeysPage />,
        }} />} />
        <Route path="api-lifecycle" element={<RoleAwarePage views={{
          super_admin: <ApiLifecyclePage />,
          faculty_manager: <ApiLifecyclePage />,
        }} />} />
        <Route path="data-quality" element={<RoleAwarePage views={{
          super_admin: <DataQualityPage />,
          faculty_manager: <DataQualityPage />,
        }} />} />
        <Route path="integrations/catalog" element={<RoleAwarePage views={{
          super_admin: <IntegrationCatalogPage />,
          faculty_manager: <IntegrationCatalogPage />,
        }} />} />
        <Route path="academic-calendar" element={<RoleAwarePage views={{ assistant: <AcademicCalendarPage />, faculty_manager: <AcademicCalendarPage />, super_admin: <AcademicCalendarPage /> }} />} />
        <Route path="institutions" element={<RoleAwarePage views={{ super_admin: <AdminInstitutionsPage /> }} />} />
        <Route path="managers" element={<RoleAwarePage views={{ super_admin: <AdminFacultyManagersPage /> }} />} />
        <Route path="licenses" element={<RoleAwarePage views={{ super_admin: <AdminLicensesPage /> }} />} />
        <Route path="plans" element={<RoleAwarePage views={{ super_admin: <AdminPlansPage /> }} />} />
        <Route path="billing" element={<RoleAwarePage views={{ super_admin: <AdminBillingPage /> }} />} />
        <Route path="billing/usage" element={<RoleAwarePage views={{ super_admin: <AdminBillingUsagePage /> }} />} />
        <Route path="storage/quotas" element={<RoleAwarePage views={{ super_admin: <AdminStorageQuotasPage /> }} />} />
        <Route path="storage/file-types" element={<RoleAwarePage views={{ super_admin: <AdminStorageFileTypesPage /> }} />} />
        <Route path="storage/statistics" element={<RoleAwarePage views={{ super_admin: <AdminStorageStatisticsPage /> }} />} />
        <Route path="storage/audit" element={<RoleAwarePage views={{ super_admin: <AdminStorageAuditPage /> }} />} />
        <Route path="storage/provider" element={<RoleAwarePage views={{ super_admin: <AdminStorageProviderPage /> }} />} />

        <Route path="departments" element={<RoleAwarePage views={{ faculty_manager: <FMDepartmentsPage /> }} />} />
        <Route path="department-usage" element={<RoleAwarePage views={{ faculty_manager: <FMDepartmentUsagePage /> }} />} />
        <Route path="costs" element={<RoleAwarePage views={{ faculty_manager: <FMCostDashboardPage /> }} />} />
        <Route path="study-programs" element={<RoleAwarePage views={{ faculty_manager: <FMStudyProgramsPage /> }} />} />
        <Route path="resources" element={<RoleAwarePage views={{ faculty_manager: <FMResourcesPage /> }} />} />
        <Route path="resource-booking" element={<RoleAwarePage views={{ faculty_manager: <ResourceBookingPage /> }} />} />
        <Route path="license" element={<RoleAwarePage views={{ faculty_manager: <FMLicensePage /> }} />} />
      </Route>

      <Route element={<ContentLibraryLayoutRoute />}>
        <Route path="content-library" element={<ContentLibraryPage />} />
      </Route>

      <Route element={<ProtectedLayoutRoute requiredRole="assistant" />}>
        <Route path={assistantRouteSegments.studentActivity} element={<StudentTrendPage />} />
        <Route path={assistantRouteSegments.courses} element={<SubjectsPage />} />
        <Route path={assistantRouteSegments.sessions} element={<SessionsPage />} />
        <Route path={assistantRouteSegments.attendanceCalendar} element={<CalendarPage />} />
        <Route path={assistantRouteSegments.attendance} element={<AttendancesPage />} />
        <Route path={assistantRouteSegments.analytics} element={<AnalyticsPage />} />
        <Route path={assistantRouteSegments.courseHealth} element={<CourseHealthPage />} />
        <Route path={assistantRouteSegments.analyticsComparison} element={<SubjectComparisonPage />} />
        <Route path={assistantRouteSegments.attendanceComparison} element={<SessionComparisonPage />} />
        <Route path={assistantRouteSegments.scoresheets} element={<ScoreSheetsPage />} />
        <Route path={assistantRouteSegments.attendanceQrCode} element={<QRPage />} />
        <Route path={assistantRouteSegments.attendanceScanner} element={<ScanStudentsPage />} />
        <Route path={assistantRouteSegments.forms} element={<FormsPage />} />
        <Route path={assistantRouteSegments.absenceReports} element={<AbsencesReportPage />} />
        <Route path={assistantRouteSegments.analyticsReports} element={<ReportsPage />} />
        <Route path={assistantRouteSegments.materials} element={<MaterialsPage />} />
        <Route path={assistantRouteSegments.docs} element={<DocumentsPage />} />
        <Route path={assistantRouteSegments.decks} element={<SlidesPage />} />
        <Route path={assistantRouteSegments.officeHours} element={<OfficeHoursPage />} />
        <Route path={assistantRouteSegments.resourceBookings} element={<ResourceBookingPage />} />
        <Route path={assistantRouteSegments.exams} element={<ExamsPage />} />
        <Route path={assistantRouteSegments.teams} element={<TeamsPage />} />
        <Route path={assistantRouteSegments.syllabus} element={<SyllabusPage />} />
        <Route path={assistantRouteSegments.coursePreview} element={<CoursePreviewPage />} />
        <Route path={assistantRouteSegments.courseDesign} element={<CourseDesignPage />} />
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
        <Route index element={<LegacyRouteRedirect to={adminRoutes.home} />} />
        <Route path="settings" element={<LegacyRouteRedirect to={adminRoutes.settings} />} />
        <Route path="institutions" element={<LegacyRouteRedirect to={adminRoutes.institutions} />} />
        <Route path="universities" element={<LegacyRouteRedirect to={adminRoutes.institutions} />} />
        <Route path="faculties" element={<LegacyRouteRedirect to={adminRoutes.institutions} />} />
        <Route path="departments" element={<LegacyRouteRedirect to={adminRoutes.institutions} />} />
        <Route path="assistants" element={<LegacyRouteRedirect to={adminRoutes.assistants} />} />
        <Route path="students" element={<LegacyRouteRedirect to={adminRoutes.students} />} />
        <Route path="managers" element={<LegacyRouteRedirect to={adminRoutes.managers} />} />
        <Route path="news" element={<LegacyRouteRedirect to={adminRoutes.announcements} />} />
        <Route path="audit" element={<LegacyRouteRedirect to={adminRoutes.audit} />} />
        <Route path="licenses" element={<LegacyRouteRedirect to={adminRoutes.licenses} />} />
        <Route path="api-keys" element={<LegacyRouteRedirect to={adminRoutes.apiKeys} />} />
        <Route path="api-lifecycle" element={<LegacyRouteRedirect to={adminRoutes.apiLifecycle} />} />
        <Route path="data-quality" element={<LegacyRouteRedirect to={adminRoutes.dataQuality} />} />
        <Route path="integrations/catalog" element={<LegacyRouteRedirect to={adminRoutes.integrationCatalog} />} />
        <Route path="plans" element={<LegacyRouteRedirect to={adminRoutes.plans} />} />
        <Route path="billing" element={<LegacyRouteRedirect to={adminRoutes.billing} />} />
        <Route path="billing/usage" element={<LegacyRouteRedirect to={adminRoutes.billingUsage} />} />
        <Route path="storage/quotas" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/file-types" element={<LegacyRouteRedirect to={adminRoutes.storageFileTypes} />} />
        <Route path="storage/statistics" element={<LegacyRouteRedirect to={adminRoutes.storageStatistics} />} />
        <Route path="storage/audit" element={<LegacyRouteRedirect to={adminRoutes.storageAudit} />} />
        <Route path="storage/provider" element={<LegacyRouteRedirect to={adminRoutes.storageProvider} />} />
      </Route>

      <Route path="/faculty-manager" element={<ProtectedLayoutRoute requiredRole="faculty_manager" />}>
        <Route index element={<LegacyRouteRedirect to={facultyManagerRoutes.home} />} />
        <Route path="settings" element={<LegacyRouteRedirect to={facultyManagerRoutes.settings} />} />
        <Route path="assistants" element={<LegacyRouteRedirect to={facultyManagerRoutes.assistants} />} />
        <Route path="students" element={<LegacyRouteRedirect to={facultyManagerRoutes.students} />} />
        <Route path="departments" element={<LegacyRouteRedirect to={facultyManagerRoutes.departments} />} />
        <Route path="department-usage" element={<LegacyRouteRedirect to={facultyManagerRoutes.departmentUsage} />} />
        <Route path="cost-dashboard" element={<LegacyRouteRedirect to={facultyManagerRoutes.costs} />} />
        <Route path="costs" element={<LegacyRouteRedirect to={facultyManagerRoutes.costs} />} />
        <Route path="study-programs" element={<LegacyRouteRedirect to={facultyManagerRoutes.studyPrograms} />} />
        <Route path="resources" element={<LegacyRouteRedirect to={facultyManagerRoutes.resources} />} />
        <Route path="resource-booking" element={<LegacyRouteRedirect to={facultyManagerRoutes.resourceBooking} />} />
        <Route path="timetable" element={<LegacyRouteRedirect to={facultyManagerRoutes.timetable} />} />
        <Route path="audit" element={<LegacyRouteRedirect to={facultyManagerRoutes.audit} />} />
        <Route path="license" element={<LegacyRouteRedirect to={facultyManagerRoutes.license} />} />
        <Route path="api-keys" element={<LegacyRouteRedirect to={facultyManagerRoutes.apiKeys} />} />
        <Route path="api-lifecycle" element={<LegacyRouteRedirect to={facultyManagerRoutes.apiLifecycle} />} />
        <Route path="data-quality" element={<LegacyRouteRedirect to={facultyManagerRoutes.dataQuality} />} />
        <Route path="integrations/catalog" element={<LegacyRouteRedirect to={facultyManagerRoutes.integrationCatalog} />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
