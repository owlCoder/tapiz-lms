import { useTranslation } from "react-i18next";
import type { AuditAction } from "../models/auditModels";

const ALL_ACTIONS: AuditAction[] = [
  "faculty_created", "faculty_deleted",
  "university_created", "university_deleted",
  "manager_created", "manager_deleted",
  "assistant_created", "assistant_activated", "assistant_deactivated", "assistant_institution_changed", "assistant_plan_changed",
  "student_activated", "student_deactivated", "student_faculty_changed",
  "department_created", "department_archived",
  "chair_created", "chair_archived",
  "sheet_created", "sheet_deleted", "sheet_locked", "sheet_unlocked",
  "form_created", "form_deleted",
  "quiz_created", "quiz_deleted", "quiz_published",
  "login", "logout", "password_reset", "two_factor_enabled", "two_factor_disabled",
];

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export function AuditActionFilter({ value, onChange }: Props) {
  const { t } = useTranslation("audit");
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 px-2 text-xs font-mono bg-ink-200 border border-border text-txt-2 rounded focus:outline-none"
    >
      <option value="">{t("filter.allActions")}</option>
      {ALL_ACTIONS.map((a) => (
        <option key={a} value={a}>{a.replace(/_/g, " ")}</option>
      ))}
    </select>
  );
}
