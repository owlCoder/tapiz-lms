import type { AuthUser } from "../../../../models/auth/AuthUser";

const META_SEPARATOR = " · ";

export function getUserInstitutionLabel(user: AuthUser | null): string {
  return [
    user?.facultyShortName ?? user?.facultyName,
    user?.universityShortName ?? user?.universityName,
  ]
    .filter(Boolean)
    .join(META_SEPARATOR);
}

export function getUserInstitutionTooltip(user: AuthUser | null): string | undefined {
  const value = [user?.facultyName, user?.universityName].filter(Boolean).join(META_SEPARATOR);
  return value || undefined;
}
