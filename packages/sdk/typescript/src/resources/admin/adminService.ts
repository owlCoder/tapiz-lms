import apiClient from "../../client/apiClient";
import { adminUserApi } from "../../client/adminUserApi";
import { departmentsApi } from "../../client/departmentsApi";
import { studentsApi } from "../../client/studentsApi";
import type { StudentImportCommitDto, StudentImportPreviewDto } from "../../contracts/admin/models/studentImportModels";
import type { DepartmentQuotaDto, UpsertDepartmentQuotaPayload } from "../../contracts/admin/models/departmentQuotaModels";
import type { DepartmentUsageRowDto } from "../../contracts/admin/models/departmentUsageModels";

const INST = "/institutions";

/**
 * Delegates to the generated `AdminUserApi` client (RouteContract migration — see
 * `apps/api/src/Presentation/contracts/adminUser/adminUserContracts.ts`), unwrapping `.data`
 * since these historically returned the bare payload, not the raw AxiosResponse. Public method
 * names/signatures are unchanged so existing `apps/web` consumers need no changes. Institution
 * department/chair CRUD stays on raw `apiClient` calls against `/institutions/admin/*`
 * (`adminInstitutionContracts.ts`, a separate already-migrated domain not covered by
 * `AdminUserApi`).
 */
export const adminService = {
  // ── Institutions ──────────────────────────────────────────────────────────
  getUniversities: () => adminUserApi.adminUserListUniversities(),
  getUniversity: (id: number) => adminUserApi.adminUserGetUniversity(id),
  createUniversity: (data: { name: string; shortName: string; city?: string | null }) =>
    adminUserApi.adminUserCreateUniversity(data),
  updateUniversity: (id: number, data: {
    name?: string; shortName?: string; city?: string | null; plan?: string;
    licenseActive?: boolean; licenseExpiresAt?: string | null;
    notificationRetentionMonths?: number | null;
    activityLogRetentionMonths?: number | null;
    auditLogRetentionMonths?: number | null;
    officeHoursRetentionMonths?: number | null;
    quizAttemptPayloadRetentionMonths?: number | null;
  }) => adminUserApi.adminUserUpdateUniversity(id, data),
  deleteUniversity: (id: number) => adminUserApi.adminUserDeleteUniversity(id),
  getFaculties: (universityId: number) => adminUserApi.adminUserListFaculties(universityId),

  // Departments & Chairs (via institutions admin routes) — separate, already-migrated domain.
  getDepartmentsByFaculty: (facId: number) => apiClient.get(`${INST}/admin/faculties/${facId}/departments`),
  createDepartment: (data: { facultyId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/departments`, data),
  updateDepartment: (id: number, data: { name: string; shortName?: string }) =>
    apiClient.patch(`${INST}/admin/departments/${id}`, data),
  archiveDepartment: (id: number, isActive: boolean) =>
    apiClient.patch(`${INST}/admin/departments/${id}/archive`, { isActive }),
  getChairsByDepartment: (deptId: number) => apiClient.get(`${INST}/admin/departments/${deptId}/chairs`),
  createChair: (data: { departmentId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/chairs`, data),
  updateChair: (id: number, data: { name: string; shortName?: string }) =>
    apiClient.patch(`${INST}/admin/chairs/${id}`, data),
  archiveChair: (id: number, isActive: boolean) =>
    apiClient.patch(`${INST}/admin/chairs/${id}/archive`, { isActive }),

  // Department quota allocation (faculty_manager, own faculty, or super_admin) — separate isolated domain, does not touch License/Invoice.
  getDepartmentQuota: (departmentId: number) =>
    departmentsApi.departmentQuotaGet(departmentId).then((r) => r.data as unknown as DepartmentQuotaDto),
  upsertDepartmentQuota: (departmentId: number, payload: UpsertDepartmentQuotaPayload) =>
    departmentsApi.departmentQuotaUpsert(departmentId, payload).then((r) => r.data as unknown as DepartmentQuotaDto),
  getFacultyDepartmentUsage: (facultyId: number) =>
    departmentsApi.departmentUsageList(facultyId).then((r) => r.data as unknown as DepartmentUsageRowDto[]),

  // Faculty CRUD (via institutions admin routes) — separate, already-migrated domain.
  createFaculty: (data: object) => apiClient.post(`${INST}/admin/faculties`, data),
  updateFaculty: (id: number, data: { name: string; shortName: string }) =>
    apiClient.patch(`${INST}/admin/faculties/${id}`, data),
  deleteFaculty: (id: number) => apiClient.delete(`${INST}/admin/faculties/${id}`),
  setFacultyLicense: (id: number, data: object) => apiClient.patch(`${INST}/admin/faculties/${id}/license`, data),
  uploadFacultyLogo: (id: number, data: { logoBase64: string }) => adminUserApi.adminUserUploadFacultyLogo(id, data),
  deleteFacultyLogo: (id: number) => adminUserApi.adminUserDeleteFacultyLogo(id),

  // ── Assistants ────────────────────────────────────────────────────────────
  getAssistants: (page = 1, limit = 25, search = "", universityId?: number | null, facultyId?: number | null) =>
    adminUserApi.adminUserListAssistants(page, limit, search, universityId ?? undefined, facultyId ?? undefined),
  getAssistant: (id: number) => adminUserApi.adminUserGetAssistant(id),
  updateAssistantInstitution: (id: number, data: { universityId?: number | null; facultyId?: number | null; departmentId?: number | null; chairId?: number | null }) =>
    adminUserApi.adminUserUpdateAssistantInstitution(id, data),
  activateAssistant: (id: number, isActive: boolean) =>
    adminUserApi.adminUserActivateAssistant(id, { isActive }),

  // ── Students ──────────────────────────────────────────────────────────────
  getStudents: (page = 1, limit = 25, search = "", universityId?: number | null, facultyId?: number | null, smer?: string | null) =>
    adminUserApi.adminUserListStudents(page, limit, search, universityId ?? undefined, facultyId ?? undefined, smer?.trim() ? smer.trim().toUpperCase() : undefined),
  activateStudent: (id: number, isActive: boolean) =>
    adminUserApi.adminUserActivateStudent(id, { isActive }),
  updateStudentFaculty: (id: number, universityId: number | null, facultyId: number | null) =>
    adminUserApi.adminUserUpdateStudentFaculty(id, { universityId, facultyId }),

  // Roster import (faculty_manager). `preview` is a dry run and writes nothing; `commit` re-reads
  // the same CSV server-side, so the preview is advisory and never a source of truth for the write.
  previewStudentImport: (csv: string) =>
    studentsApi.studentImportPreview({ csv }).then((r) => r.data as unknown as StudentImportPreviewDto),
  commitStudentImport: (csv: string) =>
    studentsApi.studentImportCommit({ csv }).then((r) => r.data as unknown as StudentImportCommitDto),

  // ── Faculty Managers ──────────────────────────────────────────────────────
  getFacultyManagers: () => adminUserApi.adminUserListManagers(),
  getFacultyManagersByFaculty: (facId: number) => adminUserApi.adminUserGetManagersByFaculty(facId),
  createFacultyManager: (data: object) => adminUserApi.adminUserCreateManager(data as Parameters<typeof adminUserApi.adminUserCreateManager>[0]),
  updateFacultyManager: (id: number, data: object) => adminUserApi.adminUserUpdateManager(id, data as Parameters<typeof adminUserApi.adminUserUpdateManager>[1]),
  activateFacultyManager: (id: number, isActive: boolean) =>
    adminUserApi.adminUserActivateManager(id, { isActive }),
  resetFacultyManagerPassword: (id: number) => adminUserApi.adminUserResetManagerPassword(id),
  deleteFacultyManager: (id: number) => adminUserApi.adminUserDeleteManager(id),
};
