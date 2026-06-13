import { lazyWithNs } from "./lazyWithNs";

export const LoginPage = lazyWithNs(() => import("../../pages/auth/LoginPage"), ["auth"]);
export const RegisterPage = lazyWithNs(() => import("../../pages/auth/RegisterPage"), ["auth"]);
export const ForgotPasswordPage = lazyWithNs(() => import("../../pages/auth/ForgotPasswordPage"), ["auth"]);
export const ResetPasswordPage = lazyWithNs(() => import("../../pages/auth/ResetPasswordPage"), ["auth"]);
export const QrConfirmPage = lazyWithNs(() => import("../../pages/auth/QrConfirmPage"), ["auth"]);
export const OAuthAuthorizePage = lazyWithNs(() => import("../../pages/auth/OAuthAuthorizePage"), ["auth"]);

export const StudentDashboard = lazyWithNs(() => import("../../pages/student/StudentDashboard"), ["dashboard", "subjects"]);
export const ScanPage = lazyWithNs(() => import("../../pages/student/evidencija/ScanPage"), ["misc"]);
export const GradesPage = lazyWithNs(() => import("../../pages/student/nastava/GradesPage"), ["subjects"]);
export const StudentCalendarPage = lazyWithNs(() => import("../../pages/student/nastava/StudentCalendarPage"), ["calendar"]);
export const QuizAttemptPage = lazyWithNs(() => import("../../pages/student/QuizAttemptPage"), ["knowledge"]);

export const AssistantDashboard = lazyWithNs(() => import("../../pages/assistant/AssistantDashboard"), ["dashboard"]);
export const StudentsPage = lazyWithNs(() => import("../../pages/assistant/studenti/StudentsPage"), ["subjects"]);
export const StudentTrendPage = lazyWithNs(() => import("../../pages/assistant/studenti/StudentTrendPage"), ["analytics"]);
export const SubjectsPage = lazyWithNs(() => import("../../pages/assistant/nastava/SubjectsPage"), ["subjects"]);
export const SessionsPage = lazyWithNs(() => import("../../pages/assistant/nastava/SessionsPage"), ["attendance"]);
export const ScoreSheetsPage = lazyWithNs(() => import("../../pages/assistant/nastava/ScoreSheetsPage"), ["scoresheet"]);
export const PostsPage = lazyWithNs(() => import("../../pages/assistant/nastava/PostsPage"), ["subjects"]);
export const MaterialsPage = lazyWithNs(() => import("../../pages/assistant/nastava/MaterialsPage"), ["subjects"]);
export const DocumentsPage = lazyWithNs(() => import("../../pages/assistant/nastava/DocumentsPage"), ["documents"]);
export const OfficeHoursPage = lazyWithNs(() => import("../../pages/assistant/nastava/OfficeHoursPage"), ["subjects"]);
export const KnowledgePage = lazyWithNs(() => import("../../pages/assistant/nastava/KnowledgePage"), ["knowledge"]);
export const AttendancesPage = lazyWithNs(() => import("../../pages/assistant/evidencija/AttendancesPage"), ["attendance"]);
export const AbsencesReportPage = lazyWithNs(() => import("../../pages/assistant/evidencija/AbsencesReportPage"), ["attendance", "analytics"]);
export const CalendarPage = lazyWithNs(() => import("../../pages/assistant/evidencija/CalendarPage"), ["calendar"]);
export const SessionComparisonPage = lazyWithNs(() => import("../../pages/assistant/evidencija/SessionComparisonPage"), ["attendance", "analytics"]);
export const QRPage = lazyWithNs(() => import("../../pages/assistant/evidencija/QRPage"), ["attendance"]);
export const AnalyticsPage = lazyWithNs(() => import("../../pages/assistant/analitika/AnalyticsPage"), ["analytics"]);
export const ReportsPage = lazyWithNs(() => import("../../pages/assistant/analitika/ReportsPage"), ["analytics"]);
export const SubjectComparisonPage = lazyWithNs(() => import("../../pages/assistant/analitika/SubjectComparisonPage"), ["analytics"]);
export const FormsPage = lazyWithNs(() => import("../../pages/assistant/forme/FormsPage"), ["forms"]);
export const TodosPage = lazyWithNs(() => import("../../pages/assistant/TodosPage"), ["common"]);
export const FMAuditPage = lazyWithNs(() => import("../../pages/faculty-manager/FMAuditPage"), ["audit", "common"]);
export const FMLicensePage = lazyWithNs(() => import("../../pages/faculty-manager/FMLicensePage"), ["common"]);

export const PublicFormPage = lazyWithNs(() => import("../../pages/public/PublicFormPage"), ["forms"]);
export const PublicFormResultsPage = lazyWithNs(() => import("../../pages/public/PublicFormResultsPage"), ["forms"]);
export const PublicMaterialPage = lazyWithNs(() => import("../../pages/public/PublicMaterialPage"), ["common"]);
export const LandingPage = lazyWithNs(() => import("../../pages/public/LandingPage"), ["landing"]);
export const PrivacyPolicyPage = lazyWithNs(() => import("../../pages/public/PrivacyPolicyPage"), ["landing"]);
export const TermsOfServicePage = lazyWithNs(() => import("../../pages/public/TermsOfServicePage"), ["landing"]);
export const StatusPage = lazyWithNs(() => import("../../pages/public/StatusPage"), ["misc"]);
export const ChangelogPage = lazyWithNs(() => import("../../pages/public/ChangelogPage"), ["misc"]);
export const NewsPage = lazyWithNs(() => import("../../pages/public/NewsPage"), ["misc"]);
export const NotFoundPage = lazyWithNs(() => import("../../pages/public/NotFoundPage"), ["misc"]);
export const ForbiddenPage = lazyWithNs(() => import("../../pages/public/ForbiddenPage"), ["misc"]);
export const ServerErrorPage = lazyWithNs(() => import("../../pages/public/ServerErrorPage"), ["misc"]);

export const AdminDashboardPage = lazyWithNs(() => import("../../pages/admin/AdminDashboardPage"), ["dashboard", "admin"]);
export const AdminUniversitiesPage = lazyWithNs(() => import("../../pages/admin/AdminUniversitiesPage"), ["admin"]);
export const AdminFacultiesPage = lazyWithNs(() => import("../../pages/admin/AdminFacultiesPage"), ["admin"]);
export const AdminDepartmentsPage = lazyWithNs(() => import("../../pages/admin/AdminDepartmentsPage"), ["admin"]);
export const AdminAssistantsPage = lazyWithNs(() => import("../../pages/admin/AdminAssistantsPage"), ["admin"]);
export const AdminStudentsPage = lazyWithNs(() => import("../../pages/admin/AdminStudentsPage"), ["admin"]);
export const AdminFacultyManagersPage = lazyWithNs(() => import("../../pages/admin/AdminFacultyManagersPage"), ["admin"]);
export const AdminNewsPage = lazyWithNs(() => import("../../pages/admin/AdminNewsPage"), ["admin"]);
export const AdminAuditPage = lazyWithNs(() => import("../../pages/admin/AdminAuditPage"), ["audit", "admin", "common"]);
export const AdminLicensesPage = lazyWithNs(() => import("../../pages/admin/AdminLicensesPage"), ["admin", "common"]);
export const AdminPlansPage = lazyWithNs(() => import("../../pages/admin/AdminPlansPage"), ["admin", "common"]);

export const FMDashboardPage = lazyWithNs(() => import("../../pages/faculty-manager/FMDashboardPage"), ["dashboard"]);
export const FMAssistantsPage = lazyWithNs(() => import("../../pages/faculty-manager/FMAssistantsPage"), ["admin"]);
export const FMStudentsPage = lazyWithNs(() => import("../../pages/faculty-manager/FMStudentsPage"), ["admin"]);
export const FMDepartmentsPage = lazyWithNs(() => import("../../pages/faculty-manager/FMDepartmentsPage"), ["admin"]);
export const FMStudyProgramsPage = lazyWithNs(() => import("../../pages/faculty-manager/FMStudyProgramsPage"), ["admin"]);
