import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Trash, Gear } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { PlanBadge } from "../PlanBadge";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export interface University {
  id: number; name: string; shortName: string; city: string | null;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; isActive: boolean | null;
}

interface Props {
  u: University;
  onEdit: (u: University) => void;
  onLicense: (u: University) => void;
  onDelete: (u: University) => void;
}

export function UniversityRow({ u, onEdit, onLicense, onDelete }: Props) {
  const { t } = useNamespace('admin');

  const licenseCell = u.licenseActive
    ? <StatusBadge variant="active" label={t("shared.status.licenseActive")} />
    : <span className="text-txt-4 text-xs">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => onEdit(u)}>{t("shared.actions.edit")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => onLicense(u)}>{t("shared.actions.license")}</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(u)}>{t("shared.actions.delete")}</Button>
    </div>
  );
  return (
    <>
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{u.name}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{u.shortName}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{u.city ?? "—"}</td>
        <td className="px-4 py-3"><PlanBadge plan={u.plan} /></td>
        <td className="px-4 py-3">{licenseCell}</td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      <tr className="md:hidden border-t border-border">
        <td colSpan={6} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{u.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] text-txt-4">{u.shortName}</span>
                {u.city && <span className="text-[11px] text-txt-4">· {u.city}</span>}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <PlanBadge plan={u.plan} />
                {licenseCell}
              </div>
            </div>
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
    </>
  );
}
