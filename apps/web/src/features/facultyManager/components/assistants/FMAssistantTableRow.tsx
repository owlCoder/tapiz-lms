import { Edit, UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../../../admin/components/shared";
import { FMAssistantEditFormCell, type FMAssistantEditForm } from "./FMAssistantEditFormCell";
import type { FMDeptOption, FMChairOption } from "./FMAssistantCreateForm";

export interface FMAssistantRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive?: boolean;
  departmentId?: number | null;
  chairId?: number | null;
}

interface Props {
  a: FMAssistantRow;
  isEditOpen: boolean;
  editForm: FMAssistantEditForm;
  onEditFormChange: (f: FMAssistantEditForm) => void;
  onEdit: (a: FMAssistantRow) => void;
  onToggleActive: (a: FMAssistantRow) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  editPending: boolean;
  departments: FMDeptOption[];
  editChairs: FMChairOption[];
  editChairsLoading?: boolean;
}

export function FMAssistantTableRow({ a, isEditOpen, editForm, onEditFormChange, onEdit, onToggleActive, onSaveEdit, onCancelEdit, editPending, departments, editChairs, editChairsLoading }: Props) {
  const active = a.isActive !== false;
  return (
    <>
      <tr className={`border-t border-border transition-colors ${isEditOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
        <td className="px-4 py-3"><StatusBadge active={active} /></td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancelEdit() : onEdit(a)}>Izmeni</Button>
            <Button
              variant={active ? "outline-danger" : "outline-success"} size="xs"
              icon={active ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(a)}>
              {active ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <FMAssistantEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancelEdit} isPending={editPending} departments={departments} chairs={editChairs} chairsLoading={editChairsLoading} />
        </tr>
      )}
    </>
  );
}
