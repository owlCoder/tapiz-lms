import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import ProtectedRoute from "./components/ProtectedRoute";
import { Spinner } from "./components/ui/Spinner";

// Auth
const LoginPage    = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));

// Student
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard"));
const ScanPage         = lazy(() => import("./pages/student/ScanPage"));
const GradesPage       = lazy(() => import("./pages/student/GradesPage"));

// Assistant
const StudentsPage    = lazy(() => import("./pages/assistant/StudentsPage"));
const SubjectsPage    = lazy(() => import("./pages/assistant/SubjectsPage"));
const SessionsPage    = lazy(() => import("./pages/assistant/SessionsPage"));
const AttendancesPage = lazy(() => import("./pages/assistant/AttendancesPage"));
const StatsPage       = lazy(() => import("./pages/assistant/StatsPage"));
const ScoreSheetsPage = lazy(() => import("./pages/assistant/ScoreSheetsPage"));
const QRPage          = lazy(() => import("./pages/assistant/QRPage"));
const ReportPage      = lazy(() => import("./pages/assistant/ReportPage"));
const FormsPage       = lazy(() => import("./pages/assistant/FormsPage"));

// Public
const PublicFormPage = lazy(() => import("./pages/public/PublicFormPage"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Spinner />
    </div>
  );
}

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === "assistant" ? "/assistant" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Public form — no auth */}
        <Route path="/forms/:token" element={<PublicFormPage />} />

        {/* Student */}
        <Route path="/dashboard"        element={<ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/scan"   element={<ProtectedRoute requiredRole="student"><ScanPage /></ProtectedRoute>} />
        <Route path="/dashboard/grades" element={<ProtectedRoute requiredRole="student"><GradesPage /></ProtectedRoute>} />

        {/* Assistant */}
        <Route path="/assistant"              element={<ProtectedRoute requiredRole="assistant"><StudentsPage /></ProtectedRoute>} />
        <Route path="/assistant/subjects"     element={<ProtectedRoute requiredRole="assistant"><SubjectsPage /></ProtectedRoute>} />
        <Route path="/assistant/sessions"     element={<ProtectedRoute requiredRole="assistant"><SessionsPage /></ProtectedRoute>} />
        <Route path="/assistant/attendances"  element={<ProtectedRoute requiredRole="assistant"><AttendancesPage /></ProtectedRoute>} />
        <Route path="/assistant/stats"        element={<ProtectedRoute requiredRole="assistant"><StatsPage /></ProtectedRoute>} />
        <Route path="/assistant/score-sheets" element={<ProtectedRoute requiredRole="assistant"><ScoreSheetsPage /></ProtectedRoute>} />
        <Route path="/assistant/reports"      element={<ProtectedRoute requiredRole="assistant"><ReportPage /></ProtectedRoute>} />
        <Route path="/assistant/qr"           element={<ProtectedRoute requiredRole="assistant"><QRPage /></ProtectedRoute>} />
        <Route path="/assistant/forms"        element={<ProtectedRoute requiredRole="assistant"><FormsPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
