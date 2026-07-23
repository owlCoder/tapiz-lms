import { useTranslation } from "react-i18next";
import { UserCheck, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import type { FMStudentRow } from "./FMStudentTableRow";

interface Props {
  s: FMStudentRow;
  onApprove: (s: FMStudentRow) => void;
  onDelete: (s: FMStudentRow) => void;
  approving?: boolean;
  deleting?: boolean;
}

export function FMPendingStudentTableRow({ s, onApprove, onDelete, approving, deleting }: Props) {
  const { t } = useTranslation("admin");
  const smerLabel = s.smer
    ? `${s.smer}${s.indexNumber ? ` · ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}`
    : "-";

  const actionBtns = (
    <div className="flex items-center gap-2">
      <Button
        variant="outline-success"
        size="xs"
        icon={<UserCheck size={12} />}
        loading={approving}
        onClick={() => onApprove(s)}
      >
        {approving ? t("fm.students.pending.approving") : t("fm.students.pending.approveLabel")}
      </Button>
      <Button
        variant="outline-danger"
        size="xs"
        icon={<Trash size={12} />}
        loading={deleting}
        onClick={() => onDelete(s)}
      >
        {deleting ? t("fm.students.pending.deleting") : t("fm.students.pending.deleteLabel")}
      </Button>
    </div>
  );

  return (
    <>
      {/* Desktop row */}
      <tr className="hidden md:table-row border-t border-border/60 transition-colors hover:bg-ink-300/50">
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{smerLabel}</td>
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-1 rounded-full text-[11px] font-semibold text-primary-300 bg-primary-300/10 px-2 py-0.5">
            {t("fm.students.pending.tab").toUpperCase()}
          </span>
        </td>
        <td className="px-4 py-3">{actionBtns}</td>
      </tr>
      {/* Mobile card */}
      <tr className="md:hidden border-t border-border/60">
        <td colSpan={5} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</p>
              <p className="text-[12px] text-txt-3 truncate">{s.email}</p>
              {s.smer && <p className="text-[11px] text-txt-4 mt-0.5">{smerLabel}</p>}
            </div>
            <span className="inline-flex items-center gap-1 shrink-0 rounded-full text-[11px] font-semibold text-primary-300 bg-primary-300/10 px-2 py-0.5">{t("fm.students.pending.tab").toUpperCase()}</span>
          </div>
          <div className="mt-2">{actionBtns}</div>
        </td>
      </tr>
    </>
  );
}

