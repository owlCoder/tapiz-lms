import { useNamespace } from "../../../../i18n/useNamespace";
import { Edit, Gear, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { PlanBadge } from "../PlanBadge";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";
import type { University } from "./UniversityRow";

interface Props {
  u: University;
  onEdit: (u: University) => void;
  onLicense: (u: University) => void;
  onDelete: (u: University) => void;
}

export function UniversityCard({ u, onEdit, onLicense, onDelete }: Props) {
  const { t } = useNamespace("admin");

  return (
    <div className="rounded-lg border border-border bg-ink-200 p-4 transition-colors hover:border-border-hi">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{u.name}</div>
          <div className="text-[11px] text-txt-4 mt-0.5">
            {u.shortName}{u.city ? ` · ${u.city}` : ""}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <PlanBadge plan={u.plan} />
            {u.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
          <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => onEdit(u)}>{t("shared.actions.edit")}</Button>
          <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => onLicense(u)}>{t("shared.actions.license")}</Button>
          <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(u)}>{t("shared.actions.delete")}</Button>
        </div>
      </div>
    </div>
  );
}
