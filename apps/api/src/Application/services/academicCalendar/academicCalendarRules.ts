import type { AcademicCalendarScope } from "../../../Domain/models/AcademicCalendar";
import type { UserRole } from "../../../Domain/types";

export function validDateRange(startsAt: Date, endsAt: Date): boolean {
  return Number.isFinite(startsAt.getTime()) && Number.isFinite(endsAt.getTime()) && startsAt < endsAt;
}

export function validAcademicYear(value: string): boolean {
  return /^\d{4}[/-]\d{4}$/.test(value.trim());
}

export function validScope(scope: AcademicCalendarScope): boolean {
  return Number.isInteger(scope.id) && scope.id > 0 && (scope.type === "university" || scope.type === "faculty");
}

export function canReadScope(actor: { role: UserRole; universityId: number | null; facultyId: number | null }, scope: AcademicCalendarScope): boolean {
  if (!validScope(scope)) return false;
  if (actor.role === "super_admin") return true;
  return scope.type === "faculty" ? scope.id === actor.facultyId : scope.id === actor.universityId;
}

export function canManageScope(actor: { role: UserRole; facultyId: number | null }, scope: AcademicCalendarScope): boolean {
  return actor.role === "super_admin" || (actor.role === "faculty_manager" && scope.type === "faculty" && scope.id === actor.facultyId);
}
