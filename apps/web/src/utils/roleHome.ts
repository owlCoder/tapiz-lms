import type { UserRole } from "../types/UserRole";

export function roleHome(role: UserRole | string | undefined): string {
  if (role === "assistant") return "/assistant";
  if (role === "super_admin") return "/super-admin";
  if (role === "faculty_manager") return "/faculty-manager";
  return "/dashboard";
}
