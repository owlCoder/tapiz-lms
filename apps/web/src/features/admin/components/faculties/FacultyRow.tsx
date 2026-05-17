import { Edit, Trash, Gear } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { PlanBadge } from "../shared";
import { FacultyEditFormCell } from "./FacultyEditFormCell";
import { FacultyLicenseFormCell } from "./FacultyLicenseFormCell";

export interface Faculty {
  id: number; name: string; shortName: string;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null;
}

export type ActiveRow = { type: "edit"; f: Faculty } | { type: "license"; f: Faculty } | null;

interface Props {
  f: Faculty;
  activeRow: ActiveRow;
  nameForm: { name: string; shortName: string };
  onNameFormChange: (v: { name: string; shortName: string }) => void;
  licForm: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onLicFormChange: (v: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onEdit: (f: Faculty) => void;
  onLicense: (f: Faculty) => void;
  onDelete: (f: Faculty) => void;
  onSaveEdit: () => void;
  onSaveLicense: () => void;
  onCancel: () => void;
  editPending: boolean;
  licensePending: boolean;
}

export function FacultyRow({ f, activeRow, nameForm, onNameFormChange, licForm, onLicFormChange, onEdit, onLicense, onDelete, onSaveEdit, onSaveLicense, onCancel, editPending, licensePending }: Props) {
  const isEditOpen = activeRow?.type === "edit" && activeRow.f.id === f.id;
  const isLicenseOpen = activeRow?.type === "license" && activeRow.f.id === f.id;
  const isActive = isEditOpen || isLicenseOpen;

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{f.name}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{f.shortName}</td>
        <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
        <td className="px-4 py-3">
          {f.licenseActive
            ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivna</span>
            : <span className="text-txt-4 text-xs">—</span>}
        </td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancel() : onEdit(f)}>Izmeni</Button>
            <Button variant={isLicenseOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isLicenseOpen ? onCancel() : onLicense(f)}>Licenca</Button>
            <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(f)}>Obriši</Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <FacultyEditFormCell form={nameForm} onChange={onNameFormChange} onSave={onSaveEdit} onCancel={onCancel} isPending={editPending} />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="border-t border-signal-400/30">
          <FacultyLicenseFormCell form={licForm} onChange={onLicFormChange} onSave={onSaveLicense} onCancel={onCancel} isPending={licensePending} />
        </tr>
      )}
    </>
  );
}
