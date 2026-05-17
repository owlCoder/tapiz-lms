import { Edit, Trash, UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../shared";
import { ManagerEditFormCell, EMPTY_EDIT } from "./ManagerEditFormCell";

export interface FacultyManager {
  id: number; facultyId: number; email: string;
  firstName: string; lastName: string; isActive: boolean | null; createdAt: string | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
}

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

interface Props {
  m: FacultyManager;
  isEditOpen: boolean;
  editForm: typeof EMPTY_EDIT;
  onEditFormChange: (f: typeof EMPTY_EDIT) => void;
  facultyLabel: (id: number) => string;
  universities: University[];
  allFaculties: Faculty[];
  onEdit: (m: FacultyManager) => void;
  onToggleActive: (m: FacultyManager) => void;
  onDelete: (m: FacultyManager) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  editPending: boolean;
}

export function ManagerTableRow({ m, isEditOpen, editForm, onEditFormChange, facultyLabel, universities, allFaculties, onEdit, onToggleActive, onDelete, onSaveEdit, onCancelEdit, editPending }: Props) {
  const facLabel = m.facultyShortName ?? facultyLabel(m.facultyId);

  const univLabel = (() => {
    if (m.universityShortName) return m.universityShortName;
    const fac = allFaculties.find((f) => f.id === m.facultyId) as (Faculty & { universityId?: number }) | undefined;
    if (fac && (fac as any).universityId) {
      const u = universities.find((u) => u.id === (fac as any).universityId);
      return u?.shortName ?? null;
    }
    return null;
  })();

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isEditOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{m.firstName} {m.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{m.email}</td>
        <td className="px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[10px] font-semibold text-txt-2 uppercase tracking-wide">{facLabel}</span>
            {univLabel && <span className="font-mono text-[9px] text-txt-4">{univLabel}</span>}
          </div>
        </td>
        <td className="px-4 py-3"><StatusBadge active={m.isActive ?? false} /></td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancelEdit() : onEdit(m)}>Izmeni</Button>
            <Button
              variant={m.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={m.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(m)}>
              {m.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
            <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(m)}>Obriši</Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <ManagerEditFormCell form={editForm} onChange={onEditFormChange} onSave={onSaveEdit} onCancel={onCancelEdit} isPending={editPending} />
        </tr>
      )}
    </>
  );
}
