import type { UserRole } from "../types/UserRole";
import { assistantHomeRoute } from "../app/routing/routeCatalog";

export function roleHome(role: UserRole | string | undefined): string {
  if (role === "assistant") return assistantHomeRoute;
  if (role === "super_admin") return assistantHomeRoute;
  if (role === "faculty_manager") return assistantHomeRoute;
  return "/dashboard";
}
