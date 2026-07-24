import type { ReactNode } from "react";
import { BarChart, CalendarCheck, CheckSquare, HardDrive, Layers, OfficeHours, ScrollText, Shield, Table, University, Users } from "@tapizlabs/ui";
import { AttendanceDemo } from "../components/demos/AttendanceDemo";
import { AttendanceTrendDemo } from "../components/demos/AttendanceTrendDemo";
import { AuditTrailDemo } from "../components/demos/AuditTrailDemo";
import { DepartmentAnalyticsDemo } from "../components/demos/DepartmentAnalyticsDemo";
import { InstitutionsDemo } from "../components/demos/InstitutionsDemo";
import { LicenseStatusDemo } from "../components/demos/LicenseStatusDemo";
import { OfficeHoursDemo } from "../components/demos/OfficeHoursDemo";
import { ScoreSheetDemo } from "../components/demos/ScoreSheetDemo";
import { SessionRosterDemo } from "../components/demos/SessionRosterDemo";
import { StaffWorkloadDemo } from "../components/demos/StaffWorkloadDemo";
import { StorageQuotaDemo } from "../components/demos/StorageQuotaDemo";
import { StudentGradesDemo } from "../components/demos/StudentGradesDemo";
import { TodosDemo } from "../components/demos/TodosDemo";
import type { ProductTourRoleId } from "./productTourRoles";

export type ProductTourDemo = {
  /** Also the i18n key under `roles.<role>.demos.<id>`. */
  id: string;
  icon: ReactNode;
  render: () => ReactNode;
};

const ICON_SIZE = 15;

export const PRODUCT_TOUR_DEMOS: Record<ProductTourRoleId, ProductTourDemo[]> = {
  student: [
    { id: "grades", icon: <Table size={ICON_SIZE} />, render: () => <StudentGradesDemo /> },
    { id: "attendance", icon: <CalendarCheck size={ICON_SIZE} />, render: () => <AttendanceDemo /> },
    { id: "officeHours", icon: <OfficeHours size={ICON_SIZE} />, render: () => <OfficeHoursDemo role="student" /> },
    { id: "todos", icon: <CheckSquare size={ICON_SIZE} />, render: () => <TodosDemo /> },
  ],
  assistant: [
    { id: "scoreSheet", icon: <Table size={ICON_SIZE} />, render: () => <ScoreSheetDemo /> },
    { id: "roster", icon: <Users size={ICON_SIZE} />, render: () => <SessionRosterDemo /> },
    { id: "officeHours", icon: <OfficeHours size={ICON_SIZE} />, render: () => <OfficeHoursDemo role="assistant" /> },
  ],
  facultyManager: [
    { id: "departments", icon: <Layers size={ICON_SIZE} />, render: () => <DepartmentAnalyticsDemo /> },
    { id: "workload", icon: <Users size={ICON_SIZE} />, render: () => <StaffWorkloadDemo /> },
    { id: "trend", icon: <BarChart size={ICON_SIZE} />, render: () => <AttendanceTrendDemo /> },
  ],
  admin: [
    { id: "institutions", icon: <University size={ICON_SIZE} />, render: () => <InstitutionsDemo /> },
    { id: "license", icon: <Shield size={ICON_SIZE} />, render: () => <LicenseStatusDemo /> },
    { id: "audit", icon: <ScrollText size={ICON_SIZE} />, render: () => <AuditTrailDemo /> },
    { id: "storage", icon: <HardDrive size={ICON_SIZE} />, render: () => <StorageQuotaDemo /> },
  ],
};
