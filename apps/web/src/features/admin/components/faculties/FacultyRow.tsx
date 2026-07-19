import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Trash, Gear, Image } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { PlanBadge } from "../PlanBadge";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export interface Faculty {
  id: number; name: string; shortName: string;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null;
  logoUrl?: string | null; logoFileId?: string | null;
}

interface Props {
  f: Faculty;
  onEdit: (f: Faculty) => void;
  onLicense: (f: Faculty) => void;
  onLogo: (f: Faculty) => void;
  onDelete: (f: Faculty) => void;
}

export function FacultyRow({ f, onEdit, onLicense, onLogo, onDelete }: Props) {
  const { t } = useNamespace('admin');

  const licenseCell = f.licenseActive
    ? <StatusBadge variant="active" label={t("shared.status.licenseActive")} />
    : <span className="text-txt-4 text-xs">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => onEdit(f)}>{t("shared.actions.edit")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />} onClick={() => onLicense(f)}>{t("shared.actions.license")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Image size={12} />} onClick={() => onLogo(f)}>Logo</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(f)}>{t("shared.actions.delete")}</Button>
    </div>
  );
  return (
    <>
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{f.name}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{f.shortName}</td>
        <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
        <td className="px-4 py-3">{licenseCell}</td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      <tr className="md:hidden border-t border-border">
        <td colSpan={5} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{f.name}</p>
              <span className="text-[11px] text-txt-4">{f.shortName}</span>
              <div className="flex items-center gap-2 mt-1">
                <PlanBadge plan={f.plan} />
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
