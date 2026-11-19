import { ActivityLogApi } from "../generated/api/activity-log-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const activityLogApi = /* @__PURE__ */ new ActivityLogApi(undefined, "", apiClient);
