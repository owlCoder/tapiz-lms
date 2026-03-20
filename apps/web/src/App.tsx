import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboard from "./pages/StudentDashboard";
import ScanPage from "./pages/ScanPage";
import AssistantStudentsPage from "./pages/AssistantStudentsPage";
import AssistantSubjectsPage from "./pages/AssistantSubjectsPage";
import AssistantSessionsPage from "./pages/AssistantSessionsPage";
import AssistantAttendancesPage from "./pages/AssistantAttendancesPage";
import AssistantStatsPage from "./pages/AssistantStatsPage";
import AssistantQRPage from "./pages/AssistantQRPage";

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === "assistant" ? "/assistant" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student routes */}
      <Route path="/dashboard" element={<ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/scan" element={<ProtectedRoute requiredRole="student"><ScanPage /></ProtectedRoute>} />

      {/* Assistant routes */}
      <Route path="/assistant" element={<ProtectedRoute requiredRole="assistant"><AssistantStudentsPage /></ProtectedRoute>} />
      <Route path="/assistant/subjects" element={<ProtectedRoute requiredRole="assistant"><AssistantSubjectsPage /></ProtectedRoute>} />
      <Route path="/assistant/sessions" element={<ProtectedRoute requiredRole="assistant"><AssistantSessionsPage /></ProtectedRoute>} />
      <Route path="/assistant/attendances" element={<ProtectedRoute requiredRole="assistant"><AssistantAttendancesPage /></ProtectedRoute>} />
      <Route path="/assistant/stats" element={<ProtectedRoute requiredRole="assistant"><AssistantStatsPage /></ProtectedRoute>} />
      <Route path="/assistant/qr" element={<ProtectedRoute requiredRole="assistant"><AssistantQRPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
