import { UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../../../admin/components/shared";

export interface FMStudentRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  smer?: string;
  indexNumber?: number;
  enrollmentYear?: number;
  isActive?: boolean;
}

interface Props {
  s: FMStudentRow;
  onToggleActive: (s: FMStudentRow) => void;
}

export function FMStudentTableRow({ s, onToggleActive }: Props) {
  const active = s.isActive !== false;
  return (
    <tr className="border-t border-border transition-colors hover:bg-ink-300/50">
      <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
      <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
      <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">
        {s.smer ? `${s.smer}${s.indexNumber ? ` · ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}` : "—"}
      </td>
      <td className="px-4 py-3"><StatusBadge active={active} /></td>
      <td className="px-4 py-3">
        <Button
          variant={active ? "outline-danger" : "outline-success"} size="xs"
          icon={active ? <UserMinus size={12} /> : <UserCheck size={12} />}
          onClick={() => onToggleActive(s)}>
          {active ? "Deaktiviraj" : "Aktiviraj"}
        </Button>
      </td>
    </tr>
  );
}
