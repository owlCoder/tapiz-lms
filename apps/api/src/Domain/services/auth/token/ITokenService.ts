
export interface InstitutionalContext {
  universityId: number | null;
  universityShortName: string | null;
  universityName: string | null;
  facultyId: number | null;
  facultyShortName: string | null;
  facultyName: string | null;
  departmentId: number | null;
  chairId: number | null;
}

export interface ITokenService {
  generateToken(
    userId: number,
    email: string,
    role: "assistant" | "student" | "super_admin" | "faculty_manager",
    firstName: string,
    lastName: string,
    institutionalContext?: InstitutionalContext,
  ): string;
  generateTempToken(userId: number, role: "super_admin" | "faculty_manager"): string;
}
