import { InstitutionsApi } from "../generated/api/institutions-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const institutionsApi = /* @__PURE__ */ new InstitutionsApi(undefined, "", apiClient);
