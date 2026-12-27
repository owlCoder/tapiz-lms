import { AdminFacultyScope } from "../../features/admin/components/scope/AdminFacultyScope";
import { type ReactNode, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HomeRedirect } from "./HomeRedirect";
import { useAuth } from "../../features/auth";
import { ProtectedPageRoute } from "./ProtectedPageRoute";
import { ProtectedLayoutRoute } from "./ProtectedLayoutRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import {
  assistantHomeRoute,
  assistantRouteSegments, assistantRoutes,
  adminRoutes,
  facultyManagerRoutes,
  legacyAssistantBaseRoute,
  legacyAssistantRouteRedirects,
} from "./routeCatalog";
import { ContentLibraryLayoutRoute, RoleAwarePage, RoleNeutralLayoutRoute } from "./RoleNeutralRoutes";
import { BootLoadingScreen } from "../BootLoadingScreen";
import type { UserRole } from "../../types/UserRole";
import {
  AdminAssistantsPage,
  AdminDashboardPage,
  AdminInstitutionsPage,
  AdminFacultyManagersPage,
  AdminApiKeysPage,
  DataQualityPage,
  AdminAuditPage,
  AdminStorageRulesPage,
  AdminStorageUsagePage,
  IntegrationCatalogPage,
  AcademicCalendarPage,
  ContentLibraryPage,
  AdminStudentsPage,
  AnalyticsPage,
  CourseHealthPage,
  AssistantDashboard,
  AttendancesPage,
  ChangelogPage,
  FMDepartmentsPage,
  FMAssistantsPage,
  FMDashboardPage,
  FMStudentsPage,
  FMStudyProgramsPage,
  ForbiddenPage,
  ServerErrorPage,
  ForgotPasswordPage,
  FormsPage,
  GradesPage,
  TranscriptPage,
  FlashcardsPage,
  QuestionBanksPage,
  QuizzesPage,
  PracticalActivitiesPage,
  ExamDrawPage,
  FlashcardSetsPage,
  ExamPapersPage,
  GradingQueuePage,
  DocumentsPage,
  SlidesPage,
  LandingPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
  LoginPage,
  MailPage,
  MaterialsPage,
  OfficeHoursPage,
  ExamsPage,
  TeamsPage,
  SyllabusPage,
  CoursePreviewPage,
  CourseDesignPage,
  NotFoundPage,
  PostsPage,
  PublicFormPage,
  PublicFormResultsPage,
  PublicMaterialPage,
  PublicFlashcardSetPage,
  QrConfirmPage,
  QRPage,
  QuizAttemptPage,
  RegisterPage,
  ResetPasswordPage,
  QrPage,
  ScoreSheetsPage,
  StatusPage,
  StudentAgendaPage,
  StudentDashboard,
  StudentTrendPage,
  StudentsPage,
  SubjectsPage,
  TodosPage,
  FMAuditPage,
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

/** The product opens on sign-in; a signed-in user goes straight to their own home. */
function RootRoute() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/home" : "/login"} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/about" element={<Suspense fallback={<BootLoadingScreen />}><LandingPage /></Suspense>} />
      <Route path="/integration" element={<Navigate to="/about" replace />} />
      <Route path="/product-tour" element={<Navigate to="/about#demo" replace />} />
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
      <Route path="/forms/:token" element={<PublicFormPage />} />
      <Route path="/forms/:token/results" element={<PublicFormResultsPage />} />
      <Route path="/public/materials/:token" element={<PublicMaterialPage />} />
      <Route path="/public/flashcard-sets/:token" element={<PublicFlashcardSetPage />} />
      <Route path="/status" element={<StatusPage />} />
      <Route path="/changelog" element={<ChangelogPage />} />
      <Route path="/news/*" element={<Navigate to="/about" replace />} />

      <Route path="/dashboard" element={<ProtectedLayoutRoute requiredRole="student" />}>
        <Route index element={<StudentDashboard />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="scan" element={<QrPage />} />
        <Route path="my-qr" element={<Navigate to="/dashboard/scan?code=1" replace />} />
        <Route path="grades" element={<GradesPage />} />
        <Route path="transcript" element={<TranscriptPage />} />
        <Route path="flashcards" element={<FlashcardsPage />} />
        <Route path="calendar" element={<Navigate to="/dashboard/agenda" replace />} />
        <Route path="agenda" element={<StudentAgendaPage />} />
        <Route path="academic-calendar" element={<Navigate to="/dashboard/agenda" replace />} />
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
          super_admin: <AdminFacultyScope allView={<AdminStudentsPage />}><FMStudentsPage /></AdminFacultyScope>,
          faculty_manager: <FMStudentsPage />,
        }} />} />
        <Route path="assistants" element={<RoleAwarePage views={{
          super_admin: <AdminFacultyScope allView={<AdminAssistantsPage />}><FMAssistantsPage /></AdminFacultyScope>,
          faculty_manager: <FMAssistantsPage />,
        }} />} />
        <Route path="announcements" element={<RoleAwarePage views={{
          assistant: <PostsPage />,
        }} />} />
        <Route path="audit" element={<RoleAwarePage views={{
          super_admin: <AdminAuditPage />,
          faculty_manager: <FMAuditPage />,
        }} />} />
        <Route path="api-keys" element={<RoleAwarePage views={{
          super_admin: <AdminApiKeysPage />,
          faculty_manager: <AdminApiKeysPage />,
        }} />} />
        <Route path="data-quality" element={<RoleAwarePage views={{
          super_admin: <DataQualityPage />,
          faculty_manager: <DataQualityPage />,
        }} />} />
        <Route path="integrations/catalog" element={<RoleAwarePage views={{
          super_admin: <IntegrationCatalogPage />,
          faculty_manager: <IntegrationCatalogPage />,
        }} />} />
        <Route path="academic-calendar" element={<RoleAwarePage views={{ assistant: <AcademicCalendarPage />, faculty_manager: <AcademicCalendarPage />, super_admin: <AdminFacultyScope><AcademicCalendarPage /></AdminFacultyScope> }} />} />
        <Route path="institutions" element={<RoleAwarePage views={{ super_admin: <AdminInstitutionsPage /> }} />} />
        <Route path="managers" element={<RoleAwarePage views={{ super_admin: <AdminFacultyManagersPage /> }} />} />
        <Route path="storage/quotas" element={<RoleAwarePage views={{ super_admin: <AdminStorageRulesPage /> }} />} />
        <Route path="storage/file-types" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/statistics" element={<LegacyRouteRedirect to={adminRoutes.storageProvider} />} />
        <Route path="storage/audit" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/provider" element={<RoleAwarePage views={{ super_admin: <AdminStorageUsagePage /> }} />} />

        <Route path="departments" element={<RoleAwarePage views={{ faculty_manager: <FMDepartmentsPage />, super_admin: <AdminFacultyScope><FMDepartmentsPage /></AdminFacultyScope> }} />} />
        <Route path="department-usage" element={<LegacyRouteRedirect to={facultyManagerRoutes.departments} />} />
        <Route path="study-programs" element={<RoleAwarePage views={{ faculty_manager: <FMStudyProgramsPage />, super_admin: <AdminFacultyScope><FMStudyProgramsPage /></AdminFacultyScope> }} />} />
      </Route>

      <Route element={<ContentLibraryLayoutRoute />}>
        <Route path="content-library" element={<ContentLibraryPage />} />
      </Route>

      <Route element={<ProtectedLayoutRoute requiredRole="assistant" />}>
        <Route path={assistantRouteSegments.studentActivity} element={<StudentTrendPage />} />
        <Route path={assistantRouteSegments.courses} element={<SubjectsPage />} />
        <Route path={assistantRouteSegments.sessions} element={<Navigate to={assistantRoutes.attendance} replace />} />
        <Route path={assistantRouteSegments.attendanceCalendar} element={<Navigate to={assistantRoutes.attendance} replace />} />
        <Route path={assistantRouteSegments.attendance} element={<AttendancesPage />} />
        <Route path={assistantRouteSegments.analytics} element={<AnalyticsPage />} />
        <Route path={assistantRouteSegments.courseHealth} element={<CourseHealthPage />} />
        <Route path={assistantRouteSegments.analyticsComparison} element={<Navigate to={assistantRoutes.analytics} replace />} />
        <Route path={assistantRouteSegments.attendanceComparison} element={<Navigate to={assistantRoutes.attendance} replace />} />
        <Route path={assistantRouteSegments.scoresheets} element={<ScoreSheetsPage />} />
        <Route path={assistantRouteSegments.attendanceQrCode} element={<QRPage />} />
        <Route path={assistantRouteSegments.attendanceScanner} element={<Navigate to={`${assistantRoutes.attendanceQrCode}?scan=1`} replace />} />
        <Route path={assistantRouteSegments.forms} element={<FormsPage />} />
        <Route path={assistantRouteSegments.absenceReports} element={<Navigate to={assistantRoutes.attendance} replace />} />
        <Route path={assistantRouteSegments.analyticsReports} element={<Navigate to={assistantRoutes.analytics} replace />} />
        <Route path={assistantRouteSegments.materials} element={<MaterialsPage />} />
        <Route path={assistantRouteSegments.docs} element={<DocumentsPage />} />
        <Route path={assistantRouteSegments.decks} element={<SlidesPage />} />
        <Route path={assistantRouteSegments.officeHours} element={<OfficeHoursPage />} />
        <Route path={assistantRouteSegments.exams} element={<ExamsPage />} />
        <Route path={assistantRouteSegments.teams} element={<TeamsPage />} />
        <Route path={assistantRouteSegments.syllabus} element={<SyllabusPage />} />
        <Route path={assistantRouteSegments.coursePreview} element={<CoursePreviewPage />} />
        <Route path={assistantRouteSegments.courseDesign} element={<CourseDesignPage />} />
        <Route path={assistantRouteSegments.assessments} element={<QuestionBanksPage />} />
        <Route path={assistantRouteSegments.quizzes} element={<QuizzesPage />} />
        <Route path={assistantRouteSegments.practical} element={<PracticalActivitiesPage />} />
        <Route path={assistantRouteSegments.examDraw} element={<ExamDrawPage />} />
        <Route path={assistantRouteSegments.flashcardSets} element={<FlashcardSetsPage />} />
        <Route path={assistantRouteSegments.examPapers} element={<ExamPapersPage />} />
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
        <Route path="audit" element={<LegacyRouteRedirect to={adminRoutes.audit} />} />
        <Route path="api-keys" element={<LegacyRouteRedirect to={adminRoutes.apiKeys} />} />
        <Route path="data-quality" element={<LegacyRouteRedirect to={adminRoutes.dataQuality} />} />
        <Route path="integrations/catalog" element={<LegacyRouteRedirect to={adminRoutes.integrationCatalog} />} />
        <Route path="storage/quotas" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/file-types" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/statistics" element={<LegacyRouteRedirect to={adminRoutes.storageProvider} />} />
        <Route path="storage/audit" element={<LegacyRouteRedirect to={adminRoutes.storageQuotas} />} />
        <Route path="storage/provider" element={<LegacyRouteRedirect to={adminRoutes.storageProvider} />} />
      </Route>

      <Route path="/faculty-manager" element={<ProtectedLayoutRoute requiredRole="faculty_manager" />}>
        <Route index element={<LegacyRouteRedirect to={facultyManagerRoutes.home} />} />
        <Route path="settings" element={<LegacyRouteRedirect to={facultyManagerRoutes.settings} />} />
        <Route path="assistants" element={<LegacyRouteRedirect to={facultyManagerRoutes.assistants} />} />
        <Route path="students" element={<LegacyRouteRedirect to={facultyManagerRoutes.students} />} />
        <Route path="departments" element={<LegacyRouteRedirect to={facultyManagerRoutes.departments} />} />
        <Route path="department-usage" element={<LegacyRouteRedirect to={facultyManagerRoutes.departments} />} />
        <Route path="study-programs" element={<LegacyRouteRedirect to={facultyManagerRoutes.studyPrograms} />} />
        <Route path="audit" element={<LegacyRouteRedirect to={facultyManagerRoutes.audit} />} />
        <Route path="api-keys" element={<LegacyRouteRedirect to={facultyManagerRoutes.apiKeys} />} />
        <Route path="data-quality" element={<LegacyRouteRedirect to={facultyManagerRoutes.dataQuality} />} />
        <Route path="integrations/catalog" element={<LegacyRouteRedirect to={facultyManagerRoutes.integrationCatalog} />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
