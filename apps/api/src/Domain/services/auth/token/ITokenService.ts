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
  facultyLogoUrl: string | null;
}

export interface ITokenService {
  generateToken(
    userId: number,
    email: string,
    role: "assistant" | "student",
    firstName: string,
    lastName: string,
    plan?: PlanType,
    institutionalContext?: InstitutionalContext,
  ): string;
}