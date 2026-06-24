import type { AuditAction } from "../models/auditModels";

const colorMap: Record<string, string> = {
  // create/activate — green
  faculty_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  university_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  manager_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  assistant_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  department_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  chair_created: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  student_activated: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  assistant_activated: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/40 dark:text-emerald-300",
  // delete/deactivate — red
  faculty_deleted: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  university_deleted: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  manager_deleted: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  student_deactivated: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  assistant_deactivated: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  department_archived: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  chair_archived: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/40 dark:text-rose-300",
  // change — amber
  student_faculty_changed: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-900/40 dark:text-amber-300",
  assistant_institution_changed: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-900/40 dark:text-amber-300",
  assistant_plan_changed: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-900/40 dark:text-amber-300",
  // auth — blue
  login: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-900/40 dark:text-sky-300",
  logout: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-900/40 dark:text-sky-300",
  password_reset: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-900/40 dark:text-sky-300",
  two_factor_enabled: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-900/40 dark:text-sky-300",
  two_factor_disabled: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-900/50 dark:bg-sky-900/40 dark:text-sky-300",
};

interface Props {
  action: AuditAction;
}

export function AuditActionBadge({ action }: Props) {
  const cls =
    colorMap[action] ??
    "border-gray-300 bg-gray-100 text-gray-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400";
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-[10px] font-mono font-semibold tracking-wide ${cls}`}
    >
      {action.replace(/_/g, " ")}
    </span>
  );
}
