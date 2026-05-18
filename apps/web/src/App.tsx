// Root router lazy-loads all page bundles and handles auth-based redirects.
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./features/auth/hooks/useAuth";
import ProtectedRoute from "./features/auth/components/ProtectedRoute";
import { useMaintenance } from "./features/dashboard/hooks/useMaintenance";
import MaintenancePage from "./pages/public/MaintenancePage";
import { SkeletonBanner } from "./shared/components/ui/skeleton/CardSkeletons";

const LoginPage          = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage       = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage"));
const ResetPasswordPage  = lazy(() => import("./pages/auth/ResetPasswordPage"));

const StudentDashboard    = lazy(() => import("./pages/student/StudentDashboard"));
const ScanPage            = lazy(() => import("./pages/student/evidencija/ScanPage"));
const GradesPage          = lazy(() => import("./pages/student/nastava/GradesPage"));
const StudentCalendarPage = lazy(() => import("./pages/student/nastava/StudentCalendarPage"));
const QuizAttemptPage     = lazy(() => import("./pages/student/QuizAttemptPage"));

const AssistantDashboard      = lazy(() => import("./pages/assistant/AssistantDashboard"));
const StudentsPage            = lazy(() => import("./pages/assistant/studenti/StudentsPage"));
const StudentTrendPage        = lazy(() => import("./pages/assistant/studenti/StudentTrendPage"));
const SubjectsPage            = lazy(() => import("./pages/assistant/nastava/SubjectsPage"));
const SessionsPage            = lazy(() => import("./pages/assistant/nastava/SessionsPage"));
const ScoreSheetsPage         = lazy(() => import("./pages/assistant/nastava/ScoreSheetsPage"));
const PostsPage               = lazy(() => import("./pages/assistant/nastava/PostsPage"));
const MaterialsPage           = lazy(() => import("./pages/assistant/nastava/MaterialsPage"));
const KnowledgePage           = lazy(() => import("./pages/assistant/nastava/KnowledgePage"));
const AttendancesPage         = lazy(() => import("./pages/assistant/evidencija/AttendancesPage"));
const AbsencesReportPage      = lazy(() => import("./pages/assistant/evidencija/AbsencesReportPage"));
const CalendarPage            = lazy(() => import("./pages/assistant/evidencija/CalendarPage"));
const SessionComparisonPage   = lazy(() => import("./pages/assistant/evidencija/SessionComparisonPage"));
const QRPage                  = lazy(() => import("./pages/assistant/evidencija/QRPage"));
const AnalyticsPage           = lazy(() => import("./pages/assistant/analitika/AnalyticsPage"));
const ReportsPage             = lazy(() => import("./pages/assistant/analitika/ReportsPage"));
const SubjectComparisonPage   = lazy(() => import("./pages/assistant/analitika/SubjectComparisonPage"));
const FormsPage               = lazy(() => import("./pages/assistant/forme/FormsPage"));

const PublicFormPage   = lazy(() => import("./pages/public/PublicFormPage"));
const LandingPage      = lazy(() => import("./pages/public/LandingPage"));
const StatusPage       = lazy(() => import("./pages/public/StatusPage"));
const ChangelogPage    = lazy(() => import("./pages/public/ChangelogPage"));

// Super Admin pages
const AdminDashboardPage       = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminUniversitiesPage    = lazy(() => import("./pages/admin/AdminUniversitiesPage"));
const AdminFacultiesPage       = lazy(() => import("./pages/admin/AdminFacultiesPage"));
const AdminDepartmentsPage     = lazy(() => import("./pages/admin/AdminDepartmentsPage"));
const AdminAssistantsPage      = lazy(() => import("./pages/admin/AdminAssistantsPage"));
const AdminStudentsPage        = lazy(() => import("./pages/admin/AdminStudentsPage"));
const AdminFacultyManagersPage = lazy(() => import("./pages/admin/AdminFacultyManagersPage"));

// Faculty Manager pages
const FMDashboardPage    = lazy(() => import("./pages/faculty-manager/FMDashboardPage"));
const FMAssistantsPage   = lazy(() => import("./pages/faculty-manager/FMAssistantsPage"));
const FMStudentsPage     = lazy(() => import("./pages/faculty-manager/FMStudentsPage"));
const FMDepartmentsPage  = lazy(() => import("./pages/faculty-manager/FMDepartmentsPage"));

function PageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-6 space-y-4">
      <SkeletonBanner />
    </div>
  );
}

function roleHome(role: string | undefined): string {
  if (role === "assistant") return "/assistant";
  if (role === "super_admin") return "/super-admin";
  if (role === "faculty_manager") return "/faculty-manager";
  return "/dashboard";
}

function HomeRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={roleHome(user?.role)} replace />;
}

// Redirects already-authenticated users away from public auth pages
function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) {
    return <Navigate to={roleHome(user?.role)} replace />;
  }
  return <>{children}</>;
}

function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { isActive, activatedBy } = useMaintenance();
  const { user } = useAuth();
  if (isActive && user?.sub !== activatedBy) return <MaintenancePage />;
  if (isActive && !user) return <MaintenancePage />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MaintenanceGate>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomeRedirect />} />
          <Route path="/login"           element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register"        element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
          <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
          <Route path="/reset-password"  element={<PublicOnlyRoute><ResetPasswordPage /></PublicOnlyRoute>} />
          <Route path="/forms/:token" element={<PublicFormPage />} />
          <Route path="/status"    element={<StatusPage />} />
          <Route path="/changelog" element={<ChangelogPage />} />

          <Route path="/dashboard"          element={<ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>} />
          <Route path="/dashboard/scan"     element={<ProtectedRoute requiredRole="student"><ScanPage /></ProtectedRoute>} />
          <Route path="/dashboard/grades"   element={<ProtectedRoute requiredRole="student"><GradesPage /></ProtectedRoute>} />
          <Route path="/dashboard/calendar" element={<ProtectedRoute requiredRole="student"><StudentCalendarPage /></ProtectedRoute>} />
          <Route path="/dashboard/quiz/:quizId" element={<ProtectedRoute requiredRole="student"><QuizAttemptPage /></ProtectedRoute>} />

          <Route path="/assistant"                    element={<ProtectedRoute requiredRole="assistant"><AssistantDashboard /></ProtectedRoute>} />
          <Route path="/assistant/students"           element={<ProtectedRoute requiredRole="assistant"><StudentsPage /></ProtectedRoute>} />
          <Route path="/assistant/subjects"           element={<ProtectedRoute requiredRole="assistant"><SubjectsPage /></ProtectedRoute>} />
          <Route path="/assistant/sessions"           element={<ProtectedRoute requiredRole="assistant"><SessionsPage /></ProtectedRoute>} />
          <Route path="/assistant/calendar"           element={<ProtectedRoute requiredRole="assistant"><CalendarPage /></ProtectedRoute>} />
          <Route path="/assistant/attendances"        element={<ProtectedRoute requiredRole="assistant"><AttendancesPage /></ProtectedRoute>} />
          <Route path="/assistant/analytics"          element={<ProtectedRoute requiredRole="assistant"><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/assistant/analytics/compare" element={<ProtectedRoute requiredRole="assistant"><SubjectComparisonPage /></ProtectedRoute>} />
          <Route path="/assistant/sessions/compare"  element={<ProtectedRoute requiredRole="assistant"><SessionComparisonPage /></ProtectedRoute>} />
          <Route path="/assistant/students/trend"    element={<ProtectedRoute requiredRole="assistant"><StudentTrendPage /></ProtectedRoute>} />
          <Route path="/assistant/score-sheets"      element={<ProtectedRoute requiredRole="assistant"><ScoreSheetsPage /></ProtectedRoute>} />
          <Route path="/assistant/qr"                element={<ProtectedRoute requiredRole="assistant"><QRPage /></ProtectedRoute>} />
          <Route path="/assistant/forms"             element={<ProtectedRoute requiredRole="assistant"><FormsPage /></ProtectedRoute>} />
          <Route path="/assistant/absences"          element={<ProtectedRoute requiredRole="assistant"><AbsencesReportPage /></ProtectedRoute>} />
          <Route path="/assistant/reports"           element={<ProtectedRoute requiredRole="assistant"><ReportsPage /></ProtectedRoute>} />
          <Route path="/assistant/posts"             element={<ProtectedRoute requiredRole="assistant"><PostsPage /></ProtectedRoute>} />
          <Route path="/assistant/materials"         element={<ProtectedRoute requiredRole="assistant"><MaterialsPage /></ProtectedRoute>} />
          <Route path="/assistant/knowledge"         element={<ProtectedRoute requiredRole="assistant"><KnowledgePage /></ProtectedRoute>} />

          {/* Super Admin */}
          <Route path="/super-admin"              element={<ProtectedRoute requiredRole="super_admin"><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/super-admin/universities" element={<ProtectedRoute requiredRole="super_admin"><AdminUniversitiesPage /></ProtectedRoute>} />
          <Route path="/super-admin/faculties"    element={<ProtectedRoute requiredRole="super_admin"><AdminFacultiesPage /></ProtectedRoute>} />
          <Route path="/super-admin/departments"  element={<ProtectedRoute requiredRole="super_admin"><AdminDepartmentsPage /></ProtectedRoute>} />
          <Route path="/super-admin/assistants"   element={<ProtectedRoute requiredRole="super_admin"><AdminAssistantsPage /></ProtectedRoute>} />
          <Route path="/super-admin/students"     element={<ProtectedRoute requiredRole="super_admin"><AdminStudentsPage /></ProtectedRoute>} />
          <Route path="/super-admin/managers"     element={<ProtectedRoute requiredRole="super_admin"><AdminFacultyManagersPage /></ProtectedRoute>} />

          {/* Faculty Manager */}
          <Route path="/faculty-manager"              element={<ProtectedRoute requiredRole="faculty_manager"><FMDashboardPage /></ProtectedRoute>} />
          <Route path="/faculty-manager/assistants"   element={<ProtectedRoute requiredRole="faculty_manager"><FMAssistantsPage /></ProtectedRoute>} />
          <Route path="/faculty-manager/students"     element={<ProtectedRoute requiredRole="faculty_manager"><FMStudentsPage /></ProtectedRoute>} />
          <Route path="/faculty-manager/departments"  element={<ProtectedRoute requiredRole="faculty_manager"><FMDepartmentsPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MaintenanceGate>
    </Suspense>
  );
}