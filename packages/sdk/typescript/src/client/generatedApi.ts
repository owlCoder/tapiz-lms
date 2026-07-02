import { ActivityLogApi, AdminUserApi, AssistantsApi, AuditApi, AuthApi, BillingApi, DraftsApi, InstitutionsApi, LicenseAdminApi, LicenseApi, NewsApi, NotificationsApi, OauthApi, OfficeHoursApi, PlanAdminApi, PlanApi, ReportsApi, SessionApi, StudentsApi, TodosApi } from "../generated/api";
import apiClient from "./apiClient";

/**
 * Generated `typescript-axios` clients wired onto the existing `apiClient` singleton
 * (its interceptors handle baseURL, bearer auth, and token refresh — see `apiClient.ts`).
 * `Configuration` is omitted: bearer auth is already attached by `apiClient`'s request
 * interceptor, not via the generated client's own auth config.
 */
export const authApi = new AuthApi(undefined, "", apiClient);
export const institutionsApi = new InstitutionsApi(undefined, "", apiClient);
export const newsApi = new NewsApi(undefined, "", apiClient);
export const notificationsApi = new NotificationsApi(undefined, "", apiClient);
export const planApi = new PlanApi(undefined, "", apiClient);
export const todosApi = new TodosApi(undefined, "", apiClient);
export const draftsApi = new DraftsApi(undefined, "", apiClient);
export const activityLogApi = new ActivityLogApi(undefined, "", apiClient);
export const officeHoursApi = new OfficeHoursApi(undefined, "", apiClient);
export const auditApi = new AuditApi(undefined, "", apiClient);
export const assistantsApi = new AssistantsApi(undefined, "", apiClient);
export const licenseApi = new LicenseApi(undefined, "", apiClient);
export const reportsApi = new ReportsApi(undefined, "", apiClient);
export const studentsApi = new StudentsApi(undefined, "", apiClient);
export const sessionApi = new SessionApi(undefined, "", apiClient);
export const oauthApi = new OauthApi(undefined, "", apiClient);
export const billingApi = new BillingApi(undefined, "", apiClient);
export const planAdminApi = new PlanAdminApi(undefined, "", apiClient);
export const licenseAdminApi = new LicenseAdminApi(undefined, "", apiClient);
export const adminUserApi = new AdminUserApi(undefined, "", apiClient);
