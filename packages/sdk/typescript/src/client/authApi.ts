import { AuthApi } from "../generated/api/auth-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const authApi = /* @__PURE__ */ new AuthApi(undefined, "", apiClient);
