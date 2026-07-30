import type { UserRole } from "../../types/UserRole";

/**
 * Whether a role has an email-preferences endpoint at all.
 *
 * This mirrors a server fact rather than a design preference: `getAssistantEmailPreferences` and
 * `getStudentEmailPreferences` are the only two, and both are role-scoped, so a faculty manager or
 * super admin opening the panel would get a 403 on every request it makes. Showing the tab to them
 * would advertise a setting they cannot hold.
 *
 * Extracted from `SettingsPage` so the rule is testable on its own. It previously read
 * `role !== "assistant"`, which hid the tab from students too and left their digest cadence (#71)
 * unreachable from the UI while the column and the endpoint both existed.
 */
export function canSetEmailPreferences(role: UserRole | undefined): boolean {
  return role === "assistant" || role === "student";
}
