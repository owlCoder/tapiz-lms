import { AssistantsApi } from "../generated/api/assistants-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const assistantsApi = /* @__PURE__ */ new AssistantsApi(undefined, "", apiClient);
