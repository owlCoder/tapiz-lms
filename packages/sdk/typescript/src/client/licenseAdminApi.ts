import { LicenseAdminApi } from "../generated/api/license-admin-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const licenseAdminApi = /* @__PURE__ */ new LicenseAdminApi(undefined, "", apiClient);
