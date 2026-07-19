import { useNamespace } from "../../../../i18n/useNamespace";
import { Edit, Gear, Image, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { PlanBadge } from "../PlanBadge";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";
import type { Faculty } from "./FacultyRow";

interface Props {
  f: Faculty;
  onEdit: (f: Faculty) => void;
  onLicense: (f: Faculty) => void;
  onLogo: (f: Faculty) => void;
  onDelete: (f: Faculty) => void;
}

export function FacultyCard({ f, onEdit, onLicense, onLogo, onDelete }: Props) {
  const { t } = useNamespace("admin");

  return (
    <div className="rounded-lg border border-border bg-ink-200 p-4 transition-colors hover:border-border-hi">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{f.name}</div>
          <div className="text-[11px] text-txt-4 mt-0.5">{f.shortName}</div>
          <div className="flex items-center gap-2 mt-2">
            <PlanBadge plan={f.plan} />
            {f.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
          <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => onEdit(f)}>{t("shared.actions.edit")}</Button>
          <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => onLicense(f)}>{t("shared.actions.license")}</Button>
          <Button variant="outline-secondary" size="xs" icon={<Image size={12} />} onClick={() => onLogo(f)}>Logo</Button>
          <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(f)}>{t("shared.actions.delete")}</Button>
        </div>
      </div>
    </div>
  );
}
