import { UserRole } from "../../types/UserRole";

export interface AuthUser {
  token: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  sub?: number;
  universityId?: number | null;
  universityShortName?: string | null;
  universityName?: string | null;
  facultyId?: number | null;
  facultyShortName?: string | null;
  facultyName?: string | null;
  departmentId?: number | null;
  chairId?: number | null;
  facultyLogoUrl?: string | null;
}
