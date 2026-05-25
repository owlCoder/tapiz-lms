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
import { env } from "./lib/env";
import { roleHome } from "./utils/roleHome";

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
const QrConfirmPage      = lazyWithNs(() => import("./pages/auth/QrConfirmPage"), ['auth']);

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
const TodosPage               = lazyWithNs(() => import("./pages/assistant/TodosPage"), ['common']);

const PublicFormPage      = lazyWithNs(() => import("./pages/public/PublicFormPage"), ['forms']);
const PublicMaterialPage  = lazyWithNs(() => import("./pages/public/PublicMaterialPage"), ['common']);
const LandingPage      = lazyWithNs(() => import("./pages/public/LandingPage"), ['landing']);
const StatusPage       = lazyWithNs(() => import("./pages/public/StatusPage"), ['misc']);
const ChangelogPage    = lazyWithNs(() => import("./pages/public/ChangelogPage"), ['misc']);
const NewsPage         = lazyWithNs(() => import("./pages/public/NewsPage"), ['misc']);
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
const AdminStatusPage          = lazyWithNs(() => import("./pages/admin/AdminStatusPage"), ['admin']);
const AdminNewsPage            = lazyWithNs(() => import("./pages/admin/AdminNewsPage"), ['admin']);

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
        {env.VITE_DEV_ENV === "true" && (
          <div className="fixed bottom-3 right-3 z-50 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded shadow select-none pointer-events-none">
            DEV
          </div>
        )}
        <LanguagePickerModal />
        <MaintenanceGate>
          <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomeRedirect />} />
          <Route path="/login"           element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register"        element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
          <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPasswordPage /></PublicOnlyRoute>} />
          <Route path="/reset-password"  element={<PublicOnlyRoute><ResetPasswordPage /></PublicOnlyRoute>} />
          <Route path="/qr-confirm"      element={<QrConfirmPage />} />
          <Route path="/forms/:token" element={<PublicFormPage />} />
          <Route path="/public/materials/:token" element={<PublicMaterialPage />} />
          <Route path="/status"    element={<StatusPage />} />
          <Route path="/changelog" element={<ChangelogPage />} />
          <Route path="/news"      element={<NewsPage />} />
          <Route path="/news/:id"  element={<NewsPage />} />

          <Route path="/dashboard" element={<ErrorBoundary><ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/dashboard/scan"     element={<ErrorBoundary><ProtectedRoute requiredRole="student"><ScanPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/dashboard/grades"   element={<ErrorBoundary><ProtectedRoute requiredRole="student"><GradesPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/dashboard/calendar" element={<ErrorBoundary><ProtectedRoute requiredRole="student"><StudentCalendarPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/dashboard/quiz/:quizId" element={<ErrorBoundary><ProtectedRoute requiredRole="student"><QuizAttemptPage /></ProtectedRoute></ErrorBoundary>} />

          <Route path="/assistant"                    element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><AssistantDashboard /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/students"           element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><StudentsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/subjects"           element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><SubjectsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/sessions"           element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><SessionsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/calendar"           element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><CalendarPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/attendances"        element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><AttendancesPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/analytics"          element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><AnalyticsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/analytics/compare" element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><SubjectComparisonPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/sessions/compare"  element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><SessionComparisonPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/students/trend"    element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><StudentTrendPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/score-sheets"      element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><ScoreSheetsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/qr"                element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><QRPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/forms"             element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><FormsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/absences"          element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><AbsencesReportPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/reports"           element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><ReportsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/posts"             element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><PostsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/materials"         element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><MaterialsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/knowledge"         element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><KnowledgePage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/assistant/todos"             element={<ErrorBoundary><ProtectedRoute requiredRole="assistant"><TodosPage /></ProtectedRoute></ErrorBoundary>} />

          {/* Super Admin */}
          <Route path="/super-admin"              element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminDashboardPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/universities" element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminUniversitiesPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/faculties"    element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminFacultiesPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/departments"  element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminDepartmentsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/assistants"   element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminAssistantsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/students"     element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminStudentsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/managers"     element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminFacultyManagersPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/status"      element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminStatusPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/super-admin/news"        element={<ErrorBoundary><ProtectedRoute requiredRole="super_admin"><AdminNewsPage /></ProtectedRoute></ErrorBoundary>} />

          {/* Faculty Manager */}
          <Route path="/faculty-manager"              element={<ErrorBoundary><ProtectedRoute requiredRole="faculty_manager"><FMDashboardPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/faculty-manager/assistants"   element={<ErrorBoundary><ProtectedRoute requiredRole="faculty_manager"><FMAssistantsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/faculty-manager/students"     element={<ErrorBoundary><ProtectedRoute requiredRole="faculty_manager"><FMStudentsPage /></ProtectedRoute></ErrorBoundary>} />
          <Route path="/faculty-manager/departments"  element={<ErrorBoundary><ProtectedRoute requiredRole="faculty_manager"><FMDepartmentsPage /></ProtectedRoute></ErrorBoundary>} />

          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MaintenanceGate>
      </Suspense>
    </ErrorBoundary>
  );
}
