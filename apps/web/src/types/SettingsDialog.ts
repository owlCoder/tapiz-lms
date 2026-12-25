
export interface AssistantProfile {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface StudentProfile {
  email: string;
  firstName: string;
  lastName: string;
  grupa: number | null;
  createdAt: string;
}

export interface SuperAdminProfile {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: string | null;
  createdAt: string | null;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: string | null;
}

export interface FacultyManagerProfile {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: string | null;
  createdAt: string;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: string | null;
  facultyShortName?: string | null;
  universityShortName?: string | null;
}
