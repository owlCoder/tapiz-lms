import { StudentsApi } from "../generated/api/students-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const studentsApi = /* @__PURE__ */ new StudentsApi(undefined, "", apiClient);
