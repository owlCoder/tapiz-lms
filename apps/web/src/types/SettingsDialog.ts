// Full-screen settings panel with sidebar navigation for appearance, account, updates, and info.
export type Section = "appearance" | "account" | "update" | "about";
export type PwView = "menu" | "form" | "success";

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

export interface ProfileCardProps {
  initials: string;
  displayName: string;
  roleLabel: string;
  displayEmail: string;
  lastLoginAt: string | null;
  createdAt: string | null;
  isActive: boolean;
  isAssistant: boolean;
}