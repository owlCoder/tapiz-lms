import type { FacultyManager } from "../../models/FacultyManager";
import type { SuperAdmin } from "../../models/SuperAdmin";
import type { Assistant } from "../../models/Assistant";
import type { Student } from "../../models/Student";

export interface LoginCandidates {
  superAdmin: SuperAdmin | null;
  facultyManager: FacultyManager | null;
  assistant: Assistant | null;
  student: Student | null;
}
