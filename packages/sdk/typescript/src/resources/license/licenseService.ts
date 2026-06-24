import apiClient from "../../client/apiClient";
import { licenseApi } from "../../client/generatedApi";
import type { EffectiveLicenseSnapshot, IssueLicensePayload, LicenseActionResult, LicenseDto, LicenseStatus } from "../../contracts/license/models/licenseModels";
import type { PlanType } from "../../contracts/plan/models/planConfig";

export const licenseService = {
  list: (params?: { status?: LicenseStatus; plan?: PlanType; isTrial?: boolean; search?: string }) =>
    apiClient.get<LicenseDto[]>("/admin/licenses", { params }).then((r) => r.data),
  issue: (payload: IssueLicensePayload) =>
    apiClient.post<LicenseActionResult>("/admin/licenses", payload).then((r) => r.data),
  send: (id: number, to?: string | null) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/send`, { to: to ?? null }).then((r) => r.data),
  revoke: (id: number, reason?: string | null) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/revoke`, { reason: reason ?? null }).then((r) => r.data),
  deactivate: (id: number) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/deactivate`, {}).then((r) => r.data),
  reactivate: (id: number) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/reactivate`, {}).then((r) => r.data),
  extend: (id: number, payload: { expiresAt?: string | null; addDays?: number | null }) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/extend`, payload).then((r) => r.data),
  upgrade: (id: number, payload: IssueLicensePayload) =>
    apiClient.post<LicenseActionResult>(`/admin/licenses/${id}/upgrade`, payload).then((r) => r.data),
  activateAsAdmin: (payload: { key: string; boundType: "faculty" | "university"; boundId: number }) =>
    apiClient.post<LicenseActionResult>("/admin/licenses/activate", payload).then((r) => r.data),
  current: () => licenseApi.licenseCurrent().then((r) => r.data as EffectiveLicenseSnapshot),
  activateForFaculty: (key: string) => licenseApi.licenseActivate({ key }).then((r) => r.data as LicenseActionResult),
};
