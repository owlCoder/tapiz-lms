import { useTranslation } from "react-i18next";
import { Edit, UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";
import { FMAssistantEditFormCell } from "./FMAssistantEditFormCell";
import type { FMAssistantEditForm, FMChairOption, FMDeptOption } from "./fmAssistantFormTypes";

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
  const { t } = useTranslation("admin");
  const active = a.isActive !== false;
  const actions = (
    <div className="flex gap-1.5">
      <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancelEdit() : onEdit(a)}>{t("shared.actions.edit")}</Button>
      <Button
        variant={active ? "outline-danger" : "outline-success"} size="xs"
        icon={active ? <UserMinus size={12} /> : <UserCheck size={12} />}
        onClick={() => onToggleActive(a)}>
        {active ? t("shared.actions.deactivate") : t("shared.actions.activate")}
      </Button>
    </div>
  );
  return (
    <>
      {/* Desktop row */}
      <tr className={`hidden md:table-row border-t border-border transition-colors ${isEditOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
        <td className="px-4 py-3"><StatusBadge active={active} /></td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      {isEditOpen && (
        <tr className="hidden md:table-row border-t border-primary-300/30">
          <FMAssistantEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancelEdit} isPending={editPending} departments={departments} chairs={editChairs} chairsLoading={editChairsLoading} />
        </tr>
      )}
      {/* Mobile card */}
      <tr className="md:hidden border-t border-border">
        <td colSpan={4} className={`px-4 py-3 ${isEditOpen ? "bg-ink-200" : ""}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</p>
              <p className="font-mono text-[11px] text-txt-3 truncate">{a.email}</p>
            </div>
            <StatusBadge active={active} />
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="md:hidden border-t border-primary-300/30">
          <FMAssistantEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancelEdit} isPending={editPending} departments={departments} chairs={editChairs} chairsLoading={editChairsLoading} />
        </tr>
      )}
    </>
  );
}
