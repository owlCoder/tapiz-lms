import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Trash, Gear } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { PlanBadge } from "../shared";
import { UniversityEditFormCell } from "./UniversityEditFormCell";
import { UniversityLicenseFormCell } from "./UniversityLicenseFormCell";

export interface University {
  id: number; name: string; shortName: string; city: string | null;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; isActive: boolean | null;
}

export type ActiveRow = { type: "edit"; u: University } | { type: "license"; u: University } | null;

interface Props {
  u: University;
  activeRow: ActiveRow;
  editForm: { name: string; shortName: string; city: string };
  onEditFormChange: (f: { name: string; shortName: string; city: string }) => void;
  licForm: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onLicFormChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onEdit: (u: University) => void;
  onLicense: (u: University) => void;
  onDelete: (u: University) => void;
  onSaveEdit: () => void;
  onSaveLicense: () => void;
  onCancel: () => void;
  editPending: boolean;
  licensePending: boolean;
}

export function UniversityRow({ u, activeRow, editForm, onEditFormChange, licForm, onLicFormChange, onEdit, onLicense, onDelete, onSaveEdit, onSaveLicense, onCancel, editPending, licensePending }: Props) {
  const { t } = useNamespace('admin');
  const isEditOpen = activeRow?.type === "edit" && activeRow.u.id === u.id;
  const isLicenseOpen = activeRow?.type === "license" && activeRow.u.id === u.id;
  const isActive = isEditOpen || isLicenseOpen;

  const licenseCell = u.licenseActive
    ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">{t("adminShared.status.licenseActive")}</span>
    : <span className="text-txt-4 text-xs">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancel() : onEdit(u)}>{t("adminShared.actions.edit")}</Button>
      <Button variant={isLicenseOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isLicenseOpen ? onCancel() : onLicense(u)}>{t("adminShared.actions.license")}</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(u)}>{t("adminShared.actions.delete")}</Button>
    </div>
  );
  return (
    <>
      <tr className={`hidden md:table-row border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{u.name}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{u.shortName}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{u.city ?? "—"}</td>
        <td className="px-4 py-3"><PlanBadge plan={u.plan} /></td>
        <td className="px-4 py-3">{licenseCell}</td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      {isEditOpen && (
        <tr className="hidden md:table-row border-t border-primary-300/30">
          <UniversityEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancel} isPending={editPending} />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="hidden md:table-row border-t border-signal-400/30">
          <UniversityLicenseFormCell form={licForm} onChange={onLicFormChange} onSave={onSaveLicense} onCancel={onCancel} isPending={licensePending} />
        </tr>
      )}
      <tr className="md:hidden border-t border-border">
        <td colSpan={6} className={`px-4 py-3 ${isActive ? "bg-ink-200" : ""}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{u.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-[10px] text-txt-4">{u.shortName}</span>
                {u.city && <span className="font-mono text-[10px] text-txt-4">· {u.city}</span>}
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
      {isEditOpen && (
        <tr className="md:hidden border-t border-primary-300/30">
          <UniversityEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancel} isPending={editPending} />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="md:hidden border-t border-signal-400/30">
          <UniversityLicenseFormCell form={licForm} onChange={onLicFormChange} onSave={onSaveLicense} onCancel={onCancel} isPending={licensePending} />
        </tr>
      )}
    </>
  );
}
