import { licenseAdminApi, licenseApi } from "../../client/generatedApi";
import type { EffectiveLicenseSnapshot, IssueLicensePayload, LicenseActionResult, LicenseDto, LicenseStatus } from "../../contracts/license/models/licenseModels";
import type { PlanType } from "../../contracts/plan/models/planConfig";

/**
 * Admin methods delegate to the generated `LicenseAdminApi` client (RouteContract migration —
 * see `apps/api/src/Presentation/contracts/license/licenseAdminContracts.ts`), unwrapping `.data`
 * since these historically returned the bare payload, not the raw AxiosResponse. Public method
 * names/signatures are unchanged so existing `apps/web` consumers need no changes.
 */
export const licenseService = {
  list: (params?: { status?: LicenseStatus; plan?: PlanType; isTrial?: boolean; search?: string }) =>
    licenseAdminApi.licenseAdminList(params?.status, params?.plan, params?.isTrial, params?.search)
      .then((r) => r.data as unknown as LicenseDto[]),
  issue: (payload: IssueLicensePayload) =>
    licenseAdminApi.licenseAdminIssue(payload as Parameters<typeof licenseAdminApi.licenseAdminIssue>[0])
      .then((r) => r.data as unknown as LicenseActionResult),
  send: (id: number, to?: string | null) =>
    licenseAdminApi.licenseAdminSend(id, { to: to ?? null }).then((r) => r.data as unknown as LicenseActionResult),
  revoke: (id: number, reason?: string | null) =>
    licenseAdminApi.licenseAdminRevoke(id, { reason: reason ?? null }).then((r) => r.data as unknown as LicenseActionResult),
  deactivate: (id: number) =>
    licenseAdminApi.licenseAdminDeactivate(id).then((r) => r.data as unknown as LicenseActionResult),
  reactivate: (id: number) =>
    licenseAdminApi.licenseAdminReactivate(id).then((r) => r.data as unknown as LicenseActionResult),
  extend: (id: number, payload: { expiresAt?: string | null; addDays?: number | null }) =>
    licenseAdminApi.licenseAdminExtend(id, payload).then((r) => r.data as unknown as LicenseActionResult),
  upgrade: (id: number, payload: IssueLicensePayload) =>
    licenseAdminApi.licenseAdminUpgrade(id, payload as Parameters<typeof licenseAdminApi.licenseAdminUpgrade>[1])
      .then((r) => r.data as unknown as LicenseActionResult),
  activateAsAdmin: (payload: { key: string; boundType: "faculty" | "university"; boundId: number }) =>
    licenseAdminApi.licenseAdminActivate(payload).then((r) => r.data as unknown as LicenseActionResult),
  delete: (id: number) => licenseAdminApi.licenseAdminDelete(id).then(() => undefined),
  current: () => licenseApi.licenseCurrent().then((r) => r.data as EffectiveLicenseSnapshot),
  activateForFaculty: (key: string) => licenseApi.licenseActivate({ key }).then((r) => r.data as LicenseActionResult),
};
