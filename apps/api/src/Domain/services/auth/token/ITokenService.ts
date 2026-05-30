import type { PlanType } from "../../../types";

export interface InstitutionalContext {
  universityId: number | null;
  universityShortName: string | null;
  universityName: string | null;
  facultyId: number | null;
  facultyShortName: string | null;
  facultyName: string | null;
  departmentId: number | null;
  chairId: number | null;
  planExpiresAt?: string | null;
}

export interface ITokenService {
  generateToken(
    userId: number,
    email: string,
    role: "assistant" | "student" | "super_admin" | "faculty_manager",
    firstName: string,
    lastName: string,
    plan?: PlanType,
    institutionalContext?: InstitutionalContext,
  ): string;
  generateTempToken(userId: number, role: "super_admin" | "faculty_manager"): string;
}
