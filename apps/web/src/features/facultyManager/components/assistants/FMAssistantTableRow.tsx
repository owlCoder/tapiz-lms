import { useTranslation } from "react-i18next";
import { Edit, UserCheck, UserMinus, BookOpen } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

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
  onEdit: (a: FMAssistantRow) => void;
  onToggleActive: (a: FMAssistantRow) => void;
  onViewSubjects: (a: FMAssistantRow) => void;
}

export function FMAssistantTableRow({ a, onEdit, onToggleActive, onViewSubjects }: Props) {
  const { t } = useTranslation("admin");
  const active = a.isActive !== false;
  const actions = (
    <div className="flex gap-1.5">
      <Button variant="outline-secondary" size="xs" icon={<BookOpen size={12} />} onClick={() => onViewSubjects(a)}>{t("fm.assistants.viewSubjects")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Edit size={12} />} onClick={() => onEdit(a)}>{t("shared.actions.edit")}</Button>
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
      <tr className="hidden md:table-row border-t border-border transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{a.email}</td>
        <td className="px-4 py-3"><StatusBadge active={active} /></td>
        <td className="px-4 py-3">{actions}</td>
      </tr>
      {/* Mobile card */}
      <tr className="md:hidden border-t border-border">
        <td colSpan={4} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</p>
              <p className="text-[12px] text-txt-3 truncate">{a.email}</p>
            </div>
            <StatusBadge active={active} />
          </div>
          <div className="mt-2">{actions}</div>
        </td>
      </tr>
    </>
  );
}

