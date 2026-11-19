import { SystemApi } from "../generated/api/system-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const systemApi = /* @__PURE__ */ new SystemApi(undefined, "", apiClient);
