import { useNamespace } from '../../../../i18n/useNamespace';
import { Users, UserCheck, UserMinus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export interface AssistantRow {
  id: number; firstName: string; lastName: string; email: string;
  isActive: boolean; plan: string; facultyId: number | null; universityId: number | null;
  facultyName?: string | null; facultyShortName?: string | null;
  universityName?: string | null; universityShortName?: string | null;
  departmentName?: string | null; chairName?: string | null;
}

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

interface Props {
  a: AssistantRow;
  allFaculties: Faculty[];
  allUniversities: University[];
  onInst: (a: AssistantRow) => void;
  onToggleActive: (a: AssistantRow) => void;
}

export function AssistantTableRow({ a, allFaculties, allUniversities, onInst, onToggleActive }: Props) {
  const { t } = useNamespace('admin');

  const facultyLabel = (() => {
    if (a.facultyShortName) return a.facultyShortName;
    if (a.facultyId) {
      const f = allFaculties.find((x) => x.id === a.facultyId);
      return f ? f.shortName : `F${a.facultyId}`;
    }
    return null;
  })();

  const univLabel = (() => {
    if (a.universityShortName) return a.universityShortName;
    if (a.universityId) {
      const u = allUniversities.find((x) => x.id === a.universityId);
      return u ? u.shortName : null;
    }
    return null;
  })();

  const instInfo = facultyLabel || univLabel ? (
    <div className="flex flex-col gap-0.5">
      {facultyLabel && <span className="font-mono text-[10px] font-semibold text-txt-2 uppercase tracking-wide">{facultyLabel}</span>}
      {a.departmentName && <span className="font-mono text-[9px] text-txt-4 truncate max-w-35" title={a.departmentName}>{a.departmentName}</span>}
      {a.chairName && <span className="font-mono text-[9px] text-primary-300 truncate max-w-35" title={a.chairName}>{a.chairName}</span>}
      {univLabel && !a.departmentName && <span className="font-mono text-[9px] text-txt-4">{univLabel}</span>}
    </div>
  ) : <span className="font-mono text-[10px] text-txt-4">—</span>;

  const actions = (
    <div className="flex gap-1.5 flex-wrap">
      <Button variant="outline-secondary" size="xs" icon={<Users size={12} />} onClick={() => onInst(a)}>
        {t("shared.actions.institution")}
      </Button>
      <Button
        variant={a.isActive ? "outline-danger" : "outline-success"} size="xs"
        icon={a.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
        onClick={() => onToggleActive(a)}>
        {a.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate")}
      </Button>
    </div>
  );
  return (
    <>
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
        <td className="px-4 py-3">{instInfo}</td>
        <td className="px-4 py-3"><StatusBadge active={a.isActive} /></td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      <tr className="md:hidden border-t border-border">
        <td colSpan={5} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</p>
              <p className="font-mono text-[11px] text-txt-3 truncate">{a.email}</p>
              <div className="mt-0.5">{instInfo}</div>
            </div>
            <StatusBadge active={a.isActive} />
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
    </>
  );
}
