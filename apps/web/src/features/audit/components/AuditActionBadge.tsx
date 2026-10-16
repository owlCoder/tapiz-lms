import type { AuditAction } from "../models/auditModels";

// Theme-adaptive token chips: good = create/activate, warn = delete/deactivate,
// signal = change, primary = auth events.
const GOOD = "border-good/30 bg-good/10 text-good";
const WARN = "border-warn/30 bg-warn/10 text-warn";
const CHANGE = "border-signal-400/30 bg-signal-400/10 text-signal-400";
const AUTH = "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1";

const colorMap: Record<string, string> = {
  // create/activate
  faculty_created: GOOD,
  university_created: GOOD,
  manager_created: GOOD,
  assistant_created: GOOD,
  department_created: GOOD,
  chair_created: GOOD,
  student_activated: GOOD,
  assistant_activated: GOOD,
  // delete/deactivate
  faculty_deleted: WARN,
  university_deleted: WARN,
  manager_deleted: WARN,
  student_deactivated: WARN,
  assistant_deactivated: WARN,
  department_archived: WARN,
  chair_archived: WARN,
  // change
  student_faculty_changed: CHANGE,
  assistant_institution_changed: CHANGE,
  assistant_plan_changed: CHANGE,
  // auth
  login: AUTH,
  logout: AUTH,
  password_reset: AUTH,
  two_factor_enabled: AUTH,
  two_factor_disabled: AUTH,
};

interface Props {
  action: AuditAction;
}

export function AuditActionBadge({ action }: Props) {
  const cls = colorMap[action] ?? "border-border-hi bg-ink-400 text-txt-3";
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-2xs font-semibold ${cls}`}
    >
      {action.replace(/_/g, " ")}
    </span>
  );
}
