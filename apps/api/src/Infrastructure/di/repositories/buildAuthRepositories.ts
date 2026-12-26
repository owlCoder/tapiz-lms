import type { Db } from "../../db/index";
import { AssistantRepository } from "../../repositories/assistant/AssistantRepository";
import { StudentBaseRepository } from "../../repositories/student/StudentBaseRepository";
import { SuperAdminRepository } from "../../repositories/SuperAdminRepository";
import { FacultyManagerRepository } from "../../repositories/FacultyManagerRepository";
import { LoginCandidateRepository } from "../../repositories/auth/LoginCandidateRepository";
import { LoginEventRepository } from "../../repositories/auth/LoginEventRepository";
import { RefreshTokenRepository } from "../../repositories/auth/RefreshTokenRepository";
import type { AppRepositories } from "../repositories";

export function buildAuthRepositories(repoDb: (name: string) => Db): Pick<
  AppRepositories,
  "assistantRepo" | "studentRepo" | "superAdminRepo" | "facultyManagerRepo" | "loginCandidateRepo"
  | "loginEventRepo" | "refreshTokenRepo"
> {
  return {
    loginEventRepo: new LoginEventRepository(repoDb("LoginEventRepository")),
    refreshTokenRepo: new RefreshTokenRepository(repoDb("RefreshTokenRepository")),
    assistantRepo: new AssistantRepository(repoDb("AssistantRepository")),
    studentRepo: new StudentBaseRepository(repoDb("StudentBaseRepository")),
    superAdminRepo: new SuperAdminRepository(repoDb("SuperAdminRepository")),
    facultyManagerRepo: new FacultyManagerRepository(repoDb("FacultyManagerRepository")),
    loginCandidateRepo: new LoginCandidateRepository(repoDb("LoginCandidateRepository")),
  };
}
