import { ReportsApi } from "../generated/api/reports-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const reportsApi = /* @__PURE__ */ new ReportsApi(undefined, "", apiClient);
