import { LicenseApi } from "../generated/api/license-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const licenseApi = /* @__PURE__ */ new LicenseApi(undefined, "", apiClient);
