import { useNamespace } from '../../../../i18n/useNamespace';
import { Book, UserCheck, UserMinus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export interface StudentRow {
  id: number; firstName: string; lastName: string; email: string;
  smer: string; indexNumber: number; enrollmentYear: number;
  isActive: boolean; universityId: number | null; facultyId: number | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
}

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

interface Props {
  s: StudentRow;
  universities: University[];
  allFaculties: Faculty[];
  onFaculty: (s: StudentRow) => void;
  onToggleActive: (s: StudentRow) => void;
}

export function StudentTableRow({ s, universities, allFaculties, onFaculty, onToggleActive }: Props) {
  const { t } = useNamespace('admin');
  const facultyLabel = s.facultyShortName ?? (s.facultyId ? (allFaculties.find((f) => f.id === s.facultyId)?.shortName ?? `F${s.facultyId}`) : null);
  const univLabel = s.universityShortName ?? (s.universityId ? (universities.find((u) => u.id === s.universityId)?.shortName ?? null) : null);

  const instInfo = facultyLabel || univLabel ? (
    <div className="flex flex-col gap-0.5">
      {facultyLabel && <span className="font-mono text-[10px] font-semibold text-txt-2 uppercase tracking-wide">{facultyLabel}</span>}
      {univLabel && <span className="font-mono text-[9px] text-txt-4">{univLabel}</span>}
    </div>
  ) : <span className="font-mono text-[10px] text-txt-4">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant="outline-secondary" size="xs" icon={<Book size={12} />} onClick={() => onFaculty(s)}>
        {t("shared.actions.faculty")}
      </Button>
      <Button
        variant={s.isActive ? "outline-danger" : "outline-success"} size="xs"
        icon={s.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
        onClick={() => onToggleActive(s)}>
        {s.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate")}
      </Button>
    </div>
  );
  return (
    <>
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
        <td className="px-4 py-3"><StatusBadge active={s.isActive} /></td>
        <td className="px-4 py-3">{instInfo}</td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      <tr className="md:hidden border-t border-border">
        <td colSpan={6} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</p>
              <p className="font-mono text-[11px] text-txt-3 truncate">{s.email}</p>
              <p className="font-mono text-[10px] text-txt-4 mt-0.5">{s.smer} {s.indexNumber}/{s.enrollmentYear}</p>
              <div className="mt-0.5">{instInfo}</div>
            </div>
            <StatusBadge active={s.isActive} />
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
    </>
  );
}
