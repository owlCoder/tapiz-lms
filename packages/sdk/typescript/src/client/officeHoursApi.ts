import { OfficeHoursApi } from "../generated/api/office-hours-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const officeHoursApi = /* @__PURE__ */ new OfficeHoursApi(undefined, "", apiClient);
