import { Book, UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../shared";
import { FacultyFormCell } from "./FacultyFormCell";

export interface StudentRow {
  id: number; firstName: string; lastName: string; email: string;
  smer: string; indexNumber: number; enrollmentYear: number;
  isActive: boolean; universityId: number | null; facultyId: number | null;
}

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

interface Props {
  s: StudentRow;
  isFacultyOpen: boolean;
  universities: University[];
  formFaculties: Faculty[];
  univId: number | "";
  facId: number | "";
  onUnivChange: (id: number | "") => void;
  onFacChange: (id: number | "") => void;
  onFaculty: (s: StudentRow) => void;
  onToggleActive: (s: StudentRow) => void;
  onSaveFaculty: () => void;
  onCancelFaculty: () => void;
  facultyPending: boolean;
}

export function StudentTableRow({ s, isFacultyOpen, universities, formFaculties, univId, facId, onUnivChange, onFacChange, onFaculty, onToggleActive, onSaveFaculty, onCancelFaculty, facultyPending }: Props) {
  return (
    <>
      <tr className={`border-t border-border transition-colors ${isFacultyOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
        <td className="px-4 py-3"><StatusBadge active={s.isActive} /></td>
        <td className="px-4 py-3 text-txt-4 text-xs">{s.facultyId ? `F:${s.facultyId}` : "—"}</td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isFacultyOpen ? "primary" : "outline-secondary"} size="xs" icon={<Book size={12} />} onClick={() => isFacultyOpen ? onCancelFaculty() : onFaculty(s)}>Fakultet</Button>
            <Button
              variant={s.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={s.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(s)}>
              {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
          </div>
        </td>
      </tr>
      {isFacultyOpen && (
        <tr className="border-t border-warn/30">
          <FacultyFormCell
            universities={universities} faculties={formFaculties}
            univId={univId} facId={facId}
            onUnivChange={onUnivChange} onFacChange={onFacChange}
            onSave={onSaveFaculty} onCancel={onCancelFaculty}
            isPending={facultyPending}
          />
        </tr>
      )}
    </>
  );
}
