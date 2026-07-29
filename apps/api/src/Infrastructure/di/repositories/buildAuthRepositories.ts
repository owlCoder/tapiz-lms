import type { Db } from "../../db/index";
import { AssistantRepository } from "../../repositories/assistant/AssistantRepository";
import { StudentBaseRepository } from "../../repositories/student/StudentBaseRepository";
import { SuperAdminRepository } from "../../repositories/SuperAdminRepository";
import { FacultyManagerRepository } from "../../repositories/FacultyManagerRepository";
import { LoginCandidateRepository } from "../../repositories/auth/LoginCandidateRepository";
import { WebauthnCredentialRepository } from "../../repositories/auth/WebauthnCredentialRepository";
import type { AppRepositories } from "../repositories";

export function buildAuthRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  "assistantRepo" | "studentRepo" | "superAdminRepo" | "facultyManagerRepo" | "loginCandidateRepo"
  | "webauthnCredentialRepo"
> {
  return {
    webauthnCredentialRepo: new WebauthnCredentialRepository(repoDb("WebauthnCredentialRepository")),
    assistantRepo: new AssistantRepository(repoDb("AssistantRepository")),
    studentRepo: new StudentBaseRepository(repoDb("StudentBaseRepository")),
    superAdminRepo: new SuperAdminRepository(repoDb("SuperAdminRepository")),
    facultyManagerRepo: new FacultyManagerRepository(repoDb("FacultyManagerRepository")),
    loginCandidateRepo: new LoginCandidateRepository(repoDb("LoginCandidateRepository")),
  };
}
