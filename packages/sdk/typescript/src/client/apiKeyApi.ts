import { ApiKeyApi } from "../generated/api/api-key-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const apiKeyApi = /* @__PURE__ */ new ApiKeyApi(undefined, "", apiClient);
