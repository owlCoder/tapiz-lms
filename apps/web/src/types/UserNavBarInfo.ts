import type { UserRole } from "./UserRole";

export interface UserNavBarInfo {
  role: UserRole;
  firstName?: string;
  lastName?: string;
  universityName?: string | null;
  universityShortName?: string | null;
  facultyName?: string | null;
  facultyShortName?: string | null;
}

