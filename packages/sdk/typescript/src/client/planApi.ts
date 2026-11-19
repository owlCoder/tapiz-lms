import { PlanApi } from "../generated/api/plan-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const planApi = /* @__PURE__ */ new PlanApi(undefined, "", apiClient);
