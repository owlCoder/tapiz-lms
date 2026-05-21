import { useTranslation } from "react-i18next";
import { UserCheck, UserMinus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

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
  const { t } = useTranslation("admin");
  const active = s.isActive !== false;
  const smerLabel = s.smer ? `${s.smer}${s.indexNumber ? ` · ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}` : "—";
  const toggleBtn = (
    <Button
      variant={active ? "outline-danger" : "outline-success"} size="xs"
      icon={active ? <UserMinus size={12} /> : <UserCheck size={12} />}
      onClick={() => onToggleActive(s)}>
      {active ? t("shared.actions.deactivate") : t("shared.actions.activate")}
    </Button>
  );
  return (
    <>
      {/* Desktop row */}
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{smerLabel}</td>
        <td className="px-4 py-3"><StatusBadge active={active} /></td>
        <td className="px-4 py-3">{toggleBtn}</td>
      </tr>
      {/* Mobile card */}
      <tr className="md:hidden border-t border-border">
        <td colSpan={5} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</p>
              <p className="font-mono text-[11px] text-txt-3 truncate">{s.email}</p>
              {s.smer && <p className="font-mono text-[10px] text-txt-4 mt-0.5">{smerLabel}</p>}
            </div>
            <StatusBadge active={active} />
          </div>
          <div className="mt-2">{toggleBtn}</div>
        </td>
      </tr>
    </>
  );
}
