import { ActivityLogApi } from "../generated/api/activity-log-api";
import { AdminUserApi } from "../generated/api/admin-user-api";
import { AssistantsApi } from "../generated/api/assistants-api";
import { AuditApi } from "../generated/api/audit-api";
import { AuthApi } from "../generated/api/auth-api";
import { BillingApi } from "../generated/api/billing-api";
import { DepartmentsApi } from "../generated/api/departments-api";
import { DraftsApi } from "../generated/api/drafts-api";
import { InstitutionsApi } from "../generated/api/institutions-api";
import { LicenseAdminApi } from "../generated/api/license-admin-api";
import { LicenseApi } from "../generated/api/license-api";
import { MailboxApi } from "../generated/api/mailbox-api";
import { NewsApi } from "../generated/api/news-api";
import { NotificationsApi } from "../generated/api/notifications-api";
import { OauthApi } from "../generated/api/oauth-api";
import { OfficeHoursApi } from "../generated/api/office-hours-api";
import { PlanAdminApi } from "../generated/api/plan-admin-api";
import { PlanApi } from "../generated/api/plan-api";
import { ReportsApi } from "../generated/api/reports-api";
import { ResourceBookingApi } from "../generated/api/resource-booking-api";
import { SessionApi } from "../generated/api/session-api";
import { StudentsApi } from "../generated/api/students-api";
import { StorageSettingsApi } from "../generated/api/storage-settings-api";
import { SystemApi } from "../generated/api/system-api";
import { TodosApi } from "../generated/api/todos-api";
import { ExamsApi } from "../generated/api/exams-api";
import { FlashcardsApi } from "../generated/api/flashcards-api";
import { FacultyManagerApi } from "../generated/api/faculty-manager-api";
import { TeamsApi } from "../generated/api/teams-api";
import { SyllabusApi } from "../generated/api/syllabus-api";
import { ApiKeyApi } from "../generated/api/api-key-api";
import { TimetableApi } from "../generated/api/timetable-api";
import apiClient from "./apiClient";

/**
 * Generated `typescript-axios` clients wired onto the existing `apiClient` singleton
 * (its interceptors handle baseURL, bearer auth, and token refresh — see `apiClient.ts`).
 * `Configuration` is omitted: bearer auth is already attached by `apiClient`'s request
 * interceptor, not via the generated client's own auth config.
 *
 * Each class is imported from its own generated file (not the `../generated/api` barrel) and
 * instantiation is marked `@__PURE__` so bundlers can tree-shake an unused client instead of
 * needing to prove the constructor has no side effects through a barrel re-export.
 */
export const authApi = /* @__PURE__ */ new AuthApi(undefined, "", apiClient);
export const institutionsApi = /* @__PURE__ */ new InstitutionsApi(undefined, "", apiClient);
export const newsApi = /* @__PURE__ */ new NewsApi(undefined, "", apiClient);
export const notificationsApi = /* @__PURE__ */ new NotificationsApi(undefined, "", apiClient);
export const planApi = /* @__PURE__ */ new PlanApi(undefined, "", apiClient);
export const todosApi = /* @__PURE__ */ new TodosApi(undefined, "", apiClient);
export const draftsApi = /* @__PURE__ */ new DraftsApi(undefined, "", apiClient);
export const activityLogApi = /* @__PURE__ */ new ActivityLogApi(undefined, "", apiClient);
export const officeHoursApi = /* @__PURE__ */ new OfficeHoursApi(undefined, "", apiClient);
export const auditApi = /* @__PURE__ */ new AuditApi(undefined, "", apiClient);
export const assistantsApi = /* @__PURE__ */ new AssistantsApi(undefined, "", apiClient);
export const licenseApi = /* @__PURE__ */ new LicenseApi(undefined, "", apiClient);
export const reportsApi = /* @__PURE__ */ new ReportsApi(undefined, "", apiClient);
export const studentsApi = /* @__PURE__ */ new StudentsApi(undefined, "", apiClient);
export const sessionApi = /* @__PURE__ */ new SessionApi(undefined, "", apiClient);
export const oauthApi = /* @__PURE__ */ new OauthApi(undefined, "", apiClient);
export const billingApi = /* @__PURE__ */ new BillingApi(undefined, "", apiClient);
export const planAdminApi = /* @__PURE__ */ new PlanAdminApi(undefined, "", apiClient);
export const licenseAdminApi = /* @__PURE__ */ new LicenseAdminApi(undefined, "", apiClient);
export const adminUserApi = /* @__PURE__ */ new AdminUserApi(undefined, "", apiClient);
export const systemApi = /* @__PURE__ */ new SystemApi(undefined, "", apiClient);
export const mailboxApi = /* @__PURE__ */ new MailboxApi(undefined, "", apiClient);
export const storageSettingsApi = /* @__PURE__ */ new StorageSettingsApi(undefined, "", apiClient);
export const examsApi = /* @__PURE__ */ new ExamsApi(undefined, "", apiClient);
export const flashcardsApi = /* @__PURE__ */ new FlashcardsApi(undefined, "", apiClient);
export const teamsApi = /* @__PURE__ */ new TeamsApi(undefined, "", apiClient);
export const syllabusApi = /* @__PURE__ */ new SyllabusApi(undefined, "", apiClient);
export const apiKeyApi = /* @__PURE__ */ new ApiKeyApi(undefined, "", apiClient);
export const facultyManagerApi = /* @__PURE__ */ new FacultyManagerApi(undefined, "", apiClient);
export const departmentsApi = /* @__PURE__ */ new DepartmentsApi(undefined, "", apiClient);
export const resourceBookingApi = /* @__PURE__ */ new ResourceBookingApi(undefined, "", apiClient);
export const timetableApi = /* @__PURE__ */ new TimetableApi(undefined, "", apiClient);
