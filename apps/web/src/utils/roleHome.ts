import type { UserRole } from "../types/UserRole";
import { assistantHomeRoute } from "../app/routing/routeCatalog";

export function roleHome(role: UserRole | string | undefined): string {
  if (role === "assistant") return assistantHomeRoute;
  if (role === "super_admin") return "/super-admin";
  if (role === "faculty_manager") return "/faculty-manager";
  return "/dashboard";
}
