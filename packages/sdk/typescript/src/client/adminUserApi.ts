import { AdminUserApi } from "../generated/api/admin-user-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const adminUserApi = /* @__PURE__ */ new AdminUserApi(undefined, "", apiClient);
