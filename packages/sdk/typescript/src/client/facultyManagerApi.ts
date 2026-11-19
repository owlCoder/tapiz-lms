import { FacultyManagerApi } from "../generated/api/faculty-manager-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const facultyManagerApi = /* @__PURE__ */ new FacultyManagerApi(undefined, "", apiClient);
