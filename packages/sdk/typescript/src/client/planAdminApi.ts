import { PlanAdminApi } from "../generated/api/plan-admin-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const planAdminApi = /* @__PURE__ */ new PlanAdminApi(undefined, "", apiClient);
