import { DraftsApi } from "../generated/api/drafts-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const draftsApi = /* @__PURE__ */ new DraftsApi(undefined, "", apiClient);
