import type { AuditAction } from "../models/auditModels";

const colorMap: Record<string, string> = {
  // create/activate — green
  faculty_created: "bg-emerald-900/40 text-emerald-300",
  university_created: "bg-emerald-900/40 text-emerald-300",
  manager_created: "bg-emerald-900/40 text-emerald-300",
  assistant_created: "bg-emerald-900/40 text-emerald-300",
  department_created: "bg-emerald-900/40 text-emerald-300",
  chair_created: "bg-emerald-900/40 text-emerald-300",
  student_activated: "bg-emerald-900/40 text-emerald-300",
  assistant_activated: "bg-emerald-900/40 text-emerald-300",
  // delete/deactivate — red
  faculty_deleted: "bg-red-900/40 text-red-300",
  university_deleted: "bg-red-900/40 text-red-300",
  manager_deleted: "bg-red-900/40 text-red-300",
  student_deactivated: "bg-red-900/40 text-red-300",
  assistant_deactivated: "bg-red-900/40 text-red-300",
  department_archived: "bg-red-900/40 text-red-300",
  chair_archived: "bg-red-900/40 text-red-300",
  // change — amber
  student_faculty_changed: "bg-amber-900/40 text-amber-300",
  assistant_institution_changed: "bg-amber-900/40 text-amber-300",
  assistant_plan_changed: "bg-amber-900/40 text-amber-300",
  // auth — blue
  login: "bg-blue-900/40 text-blue-300",
  logout: "bg-blue-900/40 text-blue-300",
  password_reset: "bg-blue-900/40 text-blue-300",
  two_factor_enabled: "bg-blue-900/40 text-blue-300",
  two_factor_disabled: "bg-blue-900/40 text-blue-300",
};

interface Props {
  action: AuditAction;
}

export function AuditActionBadge({ action }: Props) {
  const cls = colorMap[action] ?? "bg-zinc-800 text-zinc-400";
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-semibold tracking-wide ${cls}`}>
      {action.replace(/_/g, " ")}
    </span>
  );
}
