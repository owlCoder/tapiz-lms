import { SyllabusApi } from "../generated/api/syllabus-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const syllabusApi = /* @__PURE__ */ new SyllabusApi(undefined, "", apiClient);
