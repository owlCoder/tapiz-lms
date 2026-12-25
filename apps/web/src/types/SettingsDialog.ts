// Full-screen settings panel with sidebar navigation for account and info.
export type Section = "account" | "appearance" | "notifications" | "accessibility" | "language" | "guide" | "about";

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

export interface ProfileCardProps {
  initials: string;
  displayName: string;
  roleLabel: string;
  displayEmail: string;
  lastLoginAt: string | null;
  createdAt: string | null;
  isActive: boolean;
  isAssistant: boolean;
  showDates?: boolean;
}
