import { AuditApi } from "../generated/api/audit-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const auditApi = /* @__PURE__ */ new AuditApi(undefined, "", apiClient);
