import { NotificationsApi } from "../generated/api/notifications-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const notificationsApi = /* @__PURE__ */ new NotificationsApi(undefined, "", apiClient);
