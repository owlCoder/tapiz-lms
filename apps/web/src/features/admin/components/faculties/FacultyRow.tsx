import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Trash, Gear, Image } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { PlanBadge } from "../PlanBadge";
import { FacultyEditFormCell } from "./FacultyEditFormCell";
import { FacultyLicenseFormCell } from "./FacultyLicenseFormCell";
import { FacultyLogoFormCell } from "./FacultyLogoFormCell";

export interface Faculty {
  id: number; name: string; shortName: string;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null;
  logoUrl?: string | null; logoFileId?: string | null;
}

export type ActiveRow = { type: "edit"; f: Faculty } | { type: "license"; f: Faculty } | { type: "logo"; f: Faculty } | null;

interface Props {
  f: Faculty;
  activeRow: ActiveRow;
  nameForm: { name: string; shortName: string };
  onNameFormChange: (v: { name: string; shortName: string }) => void;
  licForm: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onLicFormChange: (v: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onEdit: (f: Faculty) => void;
  onLicense: (f: Faculty) => void;
  onLogo: (f: Faculty) => void;
  onDelete: (f: Faculty) => void;
  onSaveEdit: () => void;
  onSaveLicense: () => void;
  onCancel: () => void;
  editPending: boolean;
  licensePending: boolean;
}

export function FacultyRow({ f, activeRow, nameForm, onNameFormChange, licForm, onLicFormChange, onEdit, onLicense, onLogo, onDelete, onSaveEdit, onSaveLicense, onCancel, editPending, licensePending }: Props) {
  const { t } = useNamespace('admin');
  const isEditOpen = activeRow?.type === "edit" && activeRow.f.id === f.id;
  const isLicenseOpen = activeRow?.type === "license" && activeRow.f.id === f.id;
  const isLogoOpen = activeRow?.type === "logo" && activeRow.f.id === f.id;
  const isActive = isEditOpen || isLicenseOpen || isLogoOpen;

  const licenseCell = f.licenseActive
    ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">{t("shared.status.licenseActive")}</span>
    : <span className="text-txt-4 text-xs">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancel() : onEdit(f)}>{t("shared.actions.edit")}</Button>
      <Button variant={isLicenseOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isLicenseOpen ? onCancel() : onLicense(f)}>{t("shared.actions.license")}</Button>
      <Button variant={isLogoOpen ? "primary" : "outline-secondary"} size="xs" icon={<Image size={12} />} onClick={() => isLogoOpen ? onCancel() : onLogo(f)}>Logo</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(f)}>{t("shared.actions.delete")}</Button>
    </div>
  );
  return (
    <>
      <tr className={`hidden md:table-row border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{f.name}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{f.shortName}</td>
        <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
        <td className="px-4 py-3">{licenseCell}</td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      {isEditOpen && (
        <tr className="hidden md:table-row border-t border-primary-300/30">
          <FacultyEditFormCell form={nameForm} onChange={onNameFormChange} onSave={onSaveEdit} onCancel={onCancel} isPending={editPending} />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="hidden md:table-row border-t border-signal-400/30">
          <FacultyLicenseFormCell form={licForm} onChange={onLicFormChange} onSave={onSaveLicense} onCancel={onCancel} isPending={licensePending} />
        </tr>
      )}
      {isLogoOpen && (
        <tr className="hidden md:table-row border-t border-border">
          <FacultyLogoFormCell facultyId={f.id} currentLogoUrl={f.logoUrl ?? null} onClose={onCancel} />
        </tr>
      )}
      <tr className="md:hidden border-t border-border">
        <td colSpan={5} className={`px-4 py-3 ${isActive ? "bg-ink-200" : ""}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{f.name}</p>
              <span className="font-mono text-[10px] text-txt-4">{f.shortName}</span>
              <div className="flex items-center gap-2 mt-1">
                <PlanBadge plan={f.plan} />
                {licenseCell}
              </div>
            </div>
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="md:hidden border-t border-primary-300/30">
          <FacultyEditFormCell form={nameForm} onChange={onNameFormChange} onSave={onSaveEdit} onCancel={onCancel} isPending={editPending} />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="md:hidden border-t border-signal-400/30">
          <FacultyLicenseFormCell form={licForm} onChange={onLicFormChange} onSave={onSaveLicense} onCancel={onCancel} isPending={licensePending} />
        </tr>
      )}
      {isLogoOpen && (
        <tr className="md:hidden border-t border-border">
          <FacultyLogoFormCell facultyId={f.id} currentLogoUrl={f.logoUrl ?? null} onClose={onCancel} />
        </tr>
      )}
    </>
  );
}
