// Auto-generated feature barrel. Keep exports explicit to avoid TS2308 name collisions.
export { EMPTY_FM_ASSISTANT_CREATE, EMPTY_FM_ASSISTANT_EDIT, FMAssistantSkeletonRows, FMAssistantTableRow, FMAssistantSubjectsModal, FMStudentSkeletonRows, FMStudentTableRow, FMPendingStudentTableRow, StudentImportDialog, FMDepartmentsTable, FMChairsTable, FMChairAssistantsPanel, FMDepartmentQuotaPanel, FMSubjectDepartmentPanel } from "./components";
export type { FMDeptOption, FMChairOption, FMAssistantEditForm, FMAssistantRow, FMStudentRow, FMDepartment, FMChair, FMDepartmentAssistantRow } from "./components";
export { facultyManagerService } from "@tapizlabs/sdk/faculty-manager";
export type { StudyProgram, FMDepartmentSubject } from "@tapizlabs/sdk/faculty-manager";
export { FacultyKpiDashboard }  from "./components/analytics/FacultyKpiDashboard";
export { FacultyHealthScoreCard } from "./components/analytics/FacultyHealthScoreCard";
export { AssistantWorkloadTable } from "./components/analytics/AssistantWorkloadTable";
export { DepartmentComparisonTable } from "./components/analytics/DepartmentComparisonTable";
export { useFacultyKpi, useFacultyHealthScore, useAssistantWorkload, useDepartmentComparison } from "./hooks/useFacultyAnalytics";
export type { FacultyKpiSummary, SubjectActivityKpi } from "@tapizlabs/sdk/faculty-manager";
export type { FacultyHealthScore, HealthSubScore } from "@tapizlabs/sdk/faculty-manager";
export type { AssistantWorkloadKpi, DepartmentComparisonRow } from "@tapizlabs/sdk/faculty-manager";
