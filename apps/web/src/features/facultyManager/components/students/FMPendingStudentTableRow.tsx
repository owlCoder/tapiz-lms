import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox, UserCheck, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import type { FMStudentRow } from "./FMStudentTableRow";

interface Props {
  s: FMStudentRow;
  onApprove: (s: FMStudentRow) => void;
  onDelete: (s: FMStudentRow) => void;
  approving?: boolean;
  deleting?: boolean;
  /** Bulk approval selection; the checkbox is shown only when a handler is passed. */
  selected?: boolean;
  onToggleSelect?: (s: FMStudentRow) => void;
}

export const FMPendingStudentTableRow = memo(function FMPendingStudentTableRow({ s, onApprove, onDelete, approving, deleting, selected = false, onToggleSelect }: Props) {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  const selectBox = onToggleSelect ? (
    <Checkbox size="sm" checked={selected} onChange={() => onToggleSelect(s)} aria-label={tCommon("bulkApproval.selectRow", { name: `${s.firstName} ${s.lastName}` })} />
  ) : null;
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
      <tr className="hidden md:table-row tapiz-table-row">
        <td className="px-4 py-3 font-semibold text-txt-1 text-xs-plus">
          <span className="flex items-center gap-3">{selectBox}{s.firstName} {s.lastName}</span>
        </td>
        <td className="px-4 py-3 text-txt-3 text-xs">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 text-xs">{smerLabel}</td>
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-1 rounded-full text-2xs font-semibold text-txt-2 bg-(--tapiz-bg-surface-muted) px-2 py-0.5">
            {t("fm.students.pending.tab").toUpperCase()}
          </span>
        </td>
        <td className="px-4 py-3">{actionBtns}</td>
      </tr>
      {/* Mobile card */}
      <tr className="md:hidden border-t border-border/60">
        <td colSpan={5} className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            {selectBox}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-txt-1 text-xs-plus">{s.firstName} {s.lastName}</p>
              <p className="text-xs text-txt-3 truncate">{s.email}</p>
              {s.smer && <p className="text-2xs text-txt-4 mt-0.5">{smerLabel}</p>}
            </div>
            <span className="inline-flex items-center gap-1 shrink-0 rounded-full text-2xs font-semibold text-txt-2 bg-(--tapiz-bg-surface-muted) px-2 py-0.5">{t("fm.students.pending.tab").toUpperCase()}</span>
          </div>
          <div className="mt-2">{actionBtns}</div>
        </td>
      </tr>
    </>
  );
});
