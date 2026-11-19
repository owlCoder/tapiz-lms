import { TeamsApi } from "../generated/api/teams-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const teamsApi = /* @__PURE__ */ new TeamsApi(undefined, "", apiClient);
