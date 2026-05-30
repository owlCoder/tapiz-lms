import type { LoginResult } from "../../../../../Domain/dto/auth/LoginResult";
import type { FacultyManager } from "../../../../../Domain/models/FacultyManager";
import type { SuperAdmin } from "../../../../../Domain/models/SuperAdmin";
import type { Assistant } from "../../../../../Domain/models/Assistant";
import type { Student } from "../../../../../Domain/models/Student";
import type { Result } from "../../../../../shared/result";
import type { TwoFaIdentity } from "../../../../../Domain/types";

export type LoginRole = "super_admin" | "faculty_manager" | "assistant" | "student";

export interface LoginCandidates {
  superAdmin: SuperAdmin | null;
  facultyManager: FacultyManager | null;
  assistant: Assistant | null;
  student: Student | null;
}

export interface LoginAttemptInput {
  email: string;
  password: string;
  candidates: LoginCandidates;
}

export interface LoginRoleStrategy {
  readonly role: LoginRole;
  tryLogin(input: LoginAttemptInput): Promise<Result<LoginResult> | null>;
  verifyIdentity(identity: TwoFaIdentity): Promise<Result<LoginResult> | null>;
  refreshToken?(userId: number): Promise<Result<LoginResult>>;
}

export type ComparePasswordFn = (password: string, hash?: string | null) => Promise<boolean>;

