import { useTranslation } from "react-i18next";
import { Badge, Checkbox, UserCheck, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { FMStudentRow } from "../../../../features/facultyManager";
import type { PendingSelection } from "../../../../features/students";

interface Props {
  students: FMStudentRow[];
  selection: PendingSelection;
  onApprove: (student: FMStudentRow) => void;
  onDelete: (student: FMStudentRow) => void;
}

function smerLabel(s: FMStudentRow): string {
  return s.smer
    ? `${s.smer}${s.indexNumber ? ` · ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}`
    : "-";
}

export function PendingStudentsTable({ students, selection, onApprove, onDelete }: Props) {
  const { t: tSubjects } = useTranslation("subjects");
  const { t: tAdmin } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");

  const columns: Column<FMStudentRow>[] = [
    {
      id: "select",
      header: (
        <Checkbox size="sm" checked={selection.allSelected} onChange={selection.toggleAll} aria-label={tCommon("bulkApproval.selectAll")} />
      ),
      cell: (s) => (
        <Checkbox size="sm" checked={selection.isSelected(s.id)} onChange={() => selection.toggle(s.id)} aria-label={tCommon("bulkApproval.selectRow", { name: `${s.firstName} ${s.lastName}` })} />
      ),
    },
    {
      id: "name",
      header: "IME I PREZIME",
      cell: (s) => (
        <span className="text-sm font-semibold text-txt-1">
          {s.firstName} {s.lastName}
        </span>
      ),
    },
    {
      id: "email",
      header: "E-MAIL",
      cell: (s) => (
        <span className="text-sm text-txt-3">{s.email}</span>
      ),
    },
    {
      id: "smer",
      header: "SMER / INDEKS",
      cell: (s) => (
        <span className="text-sm text-txt-3">{smerLabel(s)}</span>
      ),
    },
    {
      id: "status",
      header: "STATUS",
      cell: () => (
        <Badge variant="info">
          {tAdmin("fm.students.pending.tab").toUpperCase()}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable<FMStudentRow>
      data={students}
      columns={columns}
      rowKey={(s) => String(s.id)}
      rowActions={(s) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline-success"
            size="xs"
            icon={<UserCheck size={12} />}
            onClick={() => onApprove(s)}
          >
            {tSubjects("studentsPage.approveLabel")}
          </Button>
          <Button
            variant="outline-danger"
            size="xs"
            icon={<Trash size={12} />}
            onClick={() => onDelete(s)}
          >
            {tSubjects("studentsPage.deleteLabel")}
          </Button>
        </div>
      )}
      mobileCard={(s) => (
        <div className="flex flex-col gap-2 border-t border-border px-4 py-3 text-xs">
          <div className="flex items-start justify-between gap-2">
            <Checkbox size="sm" checked={selection.isSelected(s.id)} onChange={() => selection.toggle(s.id)} aria-label={tCommon("bulkApproval.selectRow", { name: `${s.firstName} ${s.lastName}` })} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-txt-1">
                {s.firstName} {s.lastName}
              </p>
              <p className="truncate text-xs text-txt-3">{s.email}</p>
              {s.smer && (
                <p className="mt-0.5 text-xs text-txt-4">{smerLabel(s)}</p>
              )}
            </div>
            <Badge variant="info" className="shrink-0">
              {tAdmin("fm.students.pending.tab").toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline-success"
              size="xs"
              icon={<UserCheck size={12} />}
              onClick={() => onApprove(s)}
            >
              {tSubjects("studentsPage.approveLabel")}
            </Button>
            <Button
              variant="outline-danger"
              size="xs"
              icon={<Trash size={12} />}
              onClick={() => onDelete(s)}
            >
              {tSubjects("studentsPage.deleteLabel")}
            </Button>
          </div>
        </div>
      )}
    />
  );
}
