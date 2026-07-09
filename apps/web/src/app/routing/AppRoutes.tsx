import { type ReactNode, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { HomeRedirect } from "./HomeRedirect";
import { ProtectedPageRoute } from "./ProtectedPageRoute";
import { PublicOnlyRoute } from "./PublicOnlyRoute";
import {
  AbsencesReportPage,
  AdminAssistantsPage,
  AdminDashboardPage,
  AdminDepartmentsPage,
  AdminFacultiesPage,
  AdminFacultyManagersPage,
  AdminNewsPage,
  AdminLicensesPage,
  AdminPlansPage,
  AdminBillingPage,
  AdminAuditPage,
  AdminStudentsPage,
  AdminUniversitiesPage,
  AnalyticsPage,
  AssistantDashboard,
  AttendancesPage,
  CalendarPage,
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
  KnowledgePage,
  DocumentsPage,
  LandingPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
  LoginPage,
  MailPage,
  MaterialsPage,
  MyQrPage,
  OfficeHoursPage,
  NewsPage,
  NotFoundPage,
  OAuthAuthorizePage,
  PostsPage,
  PublicFormPage,
  PublicFormResultsPage,
  PublicMaterialPage,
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
  StudentDashboard,
  StudentTrendPage,
  StudentsPage,
  SubjectComparisonPage,
  SubjectsPage,
  TodosPage,
  FMAuditPage,
  FMLicensePage,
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
      <Route path="/status" element={<StatusPage />} />
      <Route path="/changelog" element={<ChangelogPage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/news/:id" element={<NewsPage />} />

      <Route path="/dashboard" element={protectedElement("student", <StudentDashboard />)} />
      <Route path="/dashboard/scan" element={protectedElement("student", <ScanPage />)} />
      <Route path="/dashboard/my-qr" element={protectedElement("student", <MyQrPage />)} />
      <Route path="/dashboard/grades" element={protectedElement("student", <GradesPage />)} />
      <Route path="/dashboard/calendar" element={protectedElement("student", <StudentCalendarPage />)} />
      <Route path="/dashboard/quiz/:quizId" element={protectedElement("student", <QuizAttemptPage />)} />
      <Route path="/dashboard/mail" element={protectedElement("student", <MailPage />)} />

      <Route path="/assistant" element={protectedElement("assistant", <AssistantDashboard />)} />
      <Route path="/assistant/students" element={protectedElement("assistant", <StudentsPage />)} />
      <Route path="/assistant/subjects" element={protectedElement("assistant", <SubjectsPage />)} />
      <Route path="/assistant/sessions" element={protectedElement("assistant", <SessionsPage />)} />
      <Route path="/assistant/calendar" element={protectedElement("assistant", <CalendarPage />)} />
      <Route path="/assistant/attendances" element={protectedElement("assistant", <AttendancesPage />)} />
      <Route path="/assistant/analytics" element={protectedElement("assistant", <AnalyticsPage />)} />
      <Route path="/assistant/analytics/compare" element={protectedElement("assistant", <SubjectComparisonPage />)} />
      <Route path="/assistant/sessions/compare" element={protectedElement("assistant", <SessionComparisonPage />)} />
      <Route path="/assistant/students/trend" element={protectedElement("assistant", <StudentTrendPage />)} />
      <Route path="/assistant/score-sheets" element={protectedElement("assistant", <ScoreSheetsPage />)} />
      <Route path="/assistant/qr" element={protectedElement("assistant", <QRPage />)} />
      <Route path="/assistant/scan-students" element={protectedElement("assistant", <ScanStudentsPage />)} />
      <Route path="/assistant/forms" element={protectedElement("assistant", <FormsPage />)} />
      <Route path="/assistant/absences" element={protectedElement("assistant", <AbsencesReportPage />)} />
      <Route path="/assistant/reports" element={protectedElement("assistant", <ReportsPage />)} />
      <Route path="/assistant/posts" element={protectedElement("assistant", <PostsPage />)} />
      <Route path="/assistant/materials" element={protectedElement("assistant", <MaterialsPage />)} />
      <Route path="/assistant/documents" element={protectedElement("assistant", <DocumentsPage />)} />
      <Route path="/assistant/office-hours" element={protectedElement("assistant", <OfficeHoursPage />)} />
      <Route path="/assistant/knowledge" element={protectedElement("assistant", <KnowledgePage />)} />
      <Route path="/assistant/todos" element={protectedElement("assistant", <TodosPage />)} />
      <Route path="/assistant/mail" element={protectedElement("assistant", <MailPage />)} />

      <Route path="/super-admin" element={protectedElement("super_admin", <AdminDashboardPage />)} />
      <Route path="/super-admin/universities" element={protectedElement("super_admin", <AdminUniversitiesPage />)} />
      <Route path="/super-admin/faculties" element={protectedElement("super_admin", <AdminFacultiesPage />)} />
      <Route path="/super-admin/departments" element={protectedElement("super_admin", <AdminDepartmentsPage />)} />
      <Route path="/super-admin/assistants" element={protectedElement("super_admin", <AdminAssistantsPage />)} />
      <Route path="/super-admin/students" element={protectedElement("super_admin", <AdminStudentsPage />)} />
      <Route path="/super-admin/managers" element={protectedElement("super_admin", <AdminFacultyManagersPage />)} />
      <Route path="/super-admin/news" element={protectedElement("super_admin", <AdminNewsPage />)} />
      <Route path="/super-admin/audit" element={protectedElement("super_admin", <AdminAuditPage />)} />
      <Route path="/super-admin/licenses" element={protectedElement("super_admin", <AdminLicensesPage />)} />
      <Route path="/super-admin/plans" element={protectedElement("super_admin", <AdminPlansPage />)} />
      <Route path="/super-admin/billing" element={protectedElement("super_admin", <AdminBillingPage />)} />

      <Route path="/faculty-manager" element={protectedElement("faculty_manager", <FMDashboardPage />)} />
      <Route path="/faculty-manager/assistants" element={protectedElement("faculty_manager", <FMAssistantsPage />)} />
      <Route path="/faculty-manager/students" element={protectedElement("faculty_manager", <FMStudentsPage />)} />
      <Route path="/faculty-manager/departments" element={protectedElement("faculty_manager", <FMDepartmentsPage />)} />
      <Route path="/faculty-manager/study-programs" element={protectedElement("faculty_manager", <FMStudyProgramsPage />)} />
      <Route path="/faculty-manager/audit" element={protectedElement("faculty_manager", <FMAuditPage />)} />
      <Route path="/faculty-manager/license" element={protectedElement("faculty_manager", <FMLicensePage />)} />

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
