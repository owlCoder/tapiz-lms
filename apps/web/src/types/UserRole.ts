export const USER_ROLES = ["student", "assistant", "faculty_manager", "super_admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const STAFF_ROLES: readonly UserRole[] = ["assistant", "faculty_manager", "super_admin"];
