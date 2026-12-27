import { useTranslation } from "react-i18next";
import { Select } from "@tapizlabs/ui";
import { ADMIN_ACTIONS, FACULTY_ACTIONS } from "./auditActions";

interface Props {
  value: string;
  onChange: (v: string) => void;
  scope?: "admin" | "faculty";
}

export function AuditActionFilter({ value, onChange, scope = "admin" }: Props) {
  const { t } = useTranslation("audit");
  const actions = scope === "faculty" ? FACULTY_ACTIONS : ADMIN_ACTIONS;
  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={t("filter.allActions")}
    >
      <option value="">{t("filter.allActions")}</option>
      {actions.map((a) => (
        <option key={a} value={a}>{t(`actions.${a}`)}</option>
      ))}
    </Select>
  );
}
