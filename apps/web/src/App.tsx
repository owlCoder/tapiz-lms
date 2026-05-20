// Root router lazy-loads all page bundles and handles auth-based redirects.
import { lazy, Suspense } from "react";
import { LanguagePickerModal } from "./shared/components/ui/LanguagePickerModal";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./features/auth/hooks/useAuth";
import ProtectedRoute from "./features/auth/components/ProtectedRoute";
import { useMaintenance } from "./features/dashboard/hooks/useMaintenance";
import MaintenancePage from "./pages/public/MaintenancePage";
import { ErrorBoundary } from "./shared/components/ui/feedback/ErrorBoundary";
import { SkeletonBanner } from "./shared/components/ui/skeleton/CardSkeletons";
import { ensureNamespace, type Namespace } from "./i18n/config";

// Preloads i18n namespace(s) alongside the JS chunk so the page renders with translations immediately
function lazyWithNs<T extends React.ComponentType<unknown>>(
  importFn: () => Promise<{ default: T }>,
  namespaces: Namespace[]
) {
  return lazy(() =>
    Promise.all([importFn(), ...namespaces.map(ns => ensureNamespace(ns))]).then(([mod]) => mod)
  );
}

const LoginPage          = lazyWithNs(() => import("./pages/auth/LoginPage"), ['auth']);
const RegisterPage       = lazyWithNs(() => import("./pages/auth/RegisterPage"), ['auth']);
const ForgotPasswordPage = lazyWithNs(() => import("./pages/auth/ForgotPasswordPage"), ['auth']);
const ResetPasswordPage  = lazyWithNs(() => import("./pages/auth/ResetPasswordPage"), ['auth']);

const StudentDashboard    = lazyWithNs(() => import("./pages/student/StudentDashboard"), ['dashboard', 'subjects']);
const ScanPage            = lazyWithNs(() => import("./pages/student/evidencija/ScanPage"), ['misc']);
const GradesPage          = lazyWithNs(() => import("./pages/student/nastava/GradesPage"), ['subjects']);
const StudentCalendarPage = lazyWithNs(() => import("./pages/student/nastava/StudentCalendarPage"), ['calendar']);
const QuizAttemptPage     = lazyWithNs(() => import("./pages/student/QuizAttemptPage"), ['knowledge']);

const AssistantDashboard      = lazyWithNs(() => import("./pages/assistant/AssistantDashboard"), ['dashboard']);
const StudentsPage            = lazyWithNs(() => import("./pages/assistant/studenti/StudentsPage"), ['subjects']);
const StudentTrendPage        = lazyWithNs(() => import("./pages/assistant/studenti/StudentTrendPage"), ['analytics']);
const SubjectsPage            = lazyWithNs(() => import("./pages/assistant/nastava/SubjectsPage"), ['subjects']);
const SessionsPage            = lazyWithNs(() => import("./pages/assistant/nastava/SessionsPage"), ['attendance']);
const ScoreSheetsPage         = lazyWithNs(() => import("./pages/assistant/nastava/ScoreSheetsPage"), ['scoresheet']);
const PostsPage               = lazyWithNs(() => import("./pages/assistant/nastava/PostsPage"), ['subjects']);
const MaterialsPage           = lazyWithNs(() => import("./pages/assistant/nastava/MaterialsPage"), ['subjects']);
const KnowledgePage           = lazyWithNs(() => import("./pages/assistant/nastava/KnowledgePage"), ['knowledge']);
const AttendancesPage         = lazyWithNs(() => import("./pages/assistant/evidencija/AttendancesPage"), ['attendance']);
const AbsencesReportPage      = lazyWithNs(() => import("./pages/assistant/evidencija/AbsencesReportPage"), ['attendance', 'analytics']);
const CalendarPage            = lazyWithNs(() => import("./pages/assistant/evidencija/CalendarPage"), ['calendar']);
const SessionComparisonPage   = lazyWithNs(() => import("./pages/assistant/evidencija/SessionComparisonPage"), ['attendance', 'analytics']);
const QRPage                  = lazyWithNs(() => import("./pages/assistant/evidencija/QRPage"), ['attendance']);
const AnalyticsPage           = lazyWithNs(() => import("./pages/assistant/analitika/AnalyticsPage"), ['analytics']);
const ReportsPage             = lazyWithNs(() => import("./pages/assistant/analitika/ReportsPage"), ['analytics']);
const SubjectComparisonPage   = lazyWithNs(() => import("./pages/assistant/analitika/SubjectComparisonPage"), ['analytics']);
const FormsPage               = lazyWithNs(() => import("./pages/assistant/forme/FormsPage"), ['forms']);

const PublicFormPage   = lazyWithNs(() => import("./pages/public/PublicFormPage"), ['forms']);
const LandingPage      = lazyWithNs(() => import("./pages/public/LandingPage"), ['landing']);
const StatusPage       = lazyWithNs(() => import("./pages/public/StatusPage"), ['misc']);
const ChangelogPage    = lazyWithNs(() => import("./pages/public/ChangelogPage"), ['misc']);
const NotFoundPage     = lazyWithNs(() => import("./pages/public/NotFoundPage"), ['misc']);
const ForbiddenPage    = lazyWithNs(() => import("./pages/public/ForbiddenPage"), ['misc']);

// Super Admin pages
const AdminDashboardPage       = lazyWithNs(() => import("./pages/admin/AdminDashboardPage"), ['dashboard', 'admin']);
const AdminUniversitiesPage    = lazyWithNs(() => import("./pages/admin/AdminUniversitiesPage"), ['admin']);
const AdminFacultiesPage       = lazyWithNs(() => import("./pages/admin/AdminFacultiesPage"), ['admin']);
const AdminDepartmentsPage     = lazyWithNs(() => import("./pages/admin/AdminDepartmentsPage"), ['admin']);
const AdminAssistantsPage      = lazyWithNs(() => import("./pages/admin/AdminAssistantsPage"), ['admin']);
const AdminStudentsPage        = lazyWithNs(() => import("./pages/admin/AdminStudentsPage"), ['admin']);
const AdminFacultyManagersPage = lazyWithNs(() => import("./pages/admin/AdminFacultyManagersPage"), ['admin']);

// Faculty Manager pages
const FMDashboardPage    = lazyWithNs(() => import("./pages/faculty-manager/FMDashboardPage"), ['dashboard']);
const FMAssistantsPage   = lazyWithNs(() => import("./pages/faculty-manager/FMAssistantsPage"), ['admin']);
const FMStudentsPage     = lazyWithNs(() => import("./pages/faculty-manager/FMStudentsPage"), ['admin']);
const FMDepartmentsPage  = lazyWithNs(() => import("./pages/faculty-manager/FMDepartmentsPage"), ['admin']);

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
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <LanguagePickerModal />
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

          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MaintenanceGate>
      </Suspense>
    </ErrorBoundary>
  );
}
