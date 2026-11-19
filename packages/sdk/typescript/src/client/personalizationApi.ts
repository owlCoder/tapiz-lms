import { PersonalizationApi } from "../generated/api/personalization-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const personalizationApi = /* @__PURE__ */ new PersonalizationApi(undefined, "", apiClient);
