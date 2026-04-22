// Root router — lazy-loads all page bundles and handles auth-based redirects.
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import ProtectedRoute from "./components/ProtectedRoute";
import { SkeletonBanner } from "./components/ui/feedback/Skeleton";

const LoginPage    = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));

const StudentDashboard      = lazy(() => import("./pages/student/StudentDashboard"));
const ScanPage              = lazy(() => import("./pages/student/ScanPage"));
const GradesPage            = lazy(() => import("./pages/student/GradesPage"));
const StudentCalendarPage   = lazy(() => import("./pages/student/StudentCalendarPage"));

const AssistantDashboard = lazy(() => import("./pages/assistant/AssistantDashboard"));
const StudentsPage    = lazy(() => import("./pages/assistant/StudentsPage"));
const SubjectsPage    = lazy(() => import("./pages/assistant/SubjectsPage"));
const SessionsPage    = lazy(() => import("./pages/assistant/SessionsPage"));
const AttendancesPage = lazy(() => import("./pages/assistant/AttendancesPage"));
const AnalyticsPage   = lazy(() => import("./pages/assistant/AnalyticsPage"));
const ScoreSheetsPage = lazy(() => import("./pages/assistant/ScoreSheetsPage"));
const QRPage          = lazy(() => import("./pages/assistant/QRPage"));
const FormsPage       = lazy(() => import("./pages/assistant/FormsPage"));
const CalendarPage    = lazy(() => import("./pages/assistant/CalendarPage"));

const PublicFormPage = lazy(() => import("./pages/public/PublicFormPage"));

function PageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-6 space-y-4">
      <SkeletonBanner />
    </div>
  );
}

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === "assistant" ? "/assistant/dashboard" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route path="/"        element={<HomeRedirect />} />
        <Route path="/login"   element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forms/:token" element={<PublicFormPage />} />

        <Route path="/dashboard"          element={<ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/scan"     element={<ProtectedRoute requiredRole="student"><ScanPage /></ProtectedRoute>} />
        <Route path="/dashboard/grades"   element={<ProtectedRoute requiredRole="student"><GradesPage /></ProtectedRoute>} />
        <Route path="/dashboard/calendar" element={<ProtectedRoute requiredRole="student"><StudentCalendarPage /></ProtectedRoute>} />

        <Route path="/assistant/dashboard"    element={<ProtectedRoute requiredRole="assistant"><AssistantDashboard /></ProtectedRoute>} />
        <Route path="/assistant"              element={<ProtectedRoute requiredRole="assistant"><StudentsPage /></ProtectedRoute>} />
        <Route path="/assistant/subjects"     element={<ProtectedRoute requiredRole="assistant"><SubjectsPage /></ProtectedRoute>} />
        <Route path="/assistant/sessions"     element={<ProtectedRoute requiredRole="assistant"><SessionsPage /></ProtectedRoute>} />
        <Route path="/assistant/calendar"     element={<ProtectedRoute requiredRole="assistant"><CalendarPage /></ProtectedRoute>} />
        <Route path="/assistant/attendances"  element={<ProtectedRoute requiredRole="assistant"><AttendancesPage /></ProtectedRoute>} />
        <Route path="/assistant/analytics"    element={<ProtectedRoute requiredRole="assistant"><AnalyticsPage /></ProtectedRoute>} />
        <Route path="/assistant/score-sheets" element={<ProtectedRoute requiredRole="assistant"><ScoreSheetsPage /></ProtectedRoute>} />
        <Route path="/assistant/qr"           element={<ProtectedRoute requiredRole="assistant"><QRPage /></ProtectedRoute>} />
        <Route path="/assistant/forms"        element={<ProtectedRoute requiredRole="assistant"><FormsPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
