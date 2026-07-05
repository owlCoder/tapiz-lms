import { useTranslation } from "react-i18next";
import { UserCheck, Trash } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { FMStudentRow } from "../../../../features/facultyManager";

interface Props {
  students: FMStudentRow[];
  onApprove: (student: FMStudentRow) => void;
  onDelete: (student: FMStudentRow) => void;
}

function smerLabel(s: FMStudentRow): string {
  return s.smer
    ? `${s.smer}${s.indexNumber ? ` · ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}`
    : "—";
}

export function PendingStudentsTable({ students, onApprove, onDelete }: Props) {
  const { t: tSubjects } = useTranslation("subjects");
  const { t: tAdmin } = useTranslation("admin");

  const columns: Column<FMStudentRow>[] = [
    {
      id: "name",
      header: "IME I PREZIME",
      cell: (s) => (
        <span className="text-[13px] font-semibold text-txt-1">
          {s.firstName} {s.lastName}
        </span>
      ),
    },
    {
      id: "email",
      header: "E-MAIL",
      cell: (s) => (
        <span className="text-txt-3 font-mono text-[11px]">{s.email}</span>
      ),
    },
    {
      id: "smer",
      header: "SMER / INDEKS",
      cell: (s) => (
        <span className="text-txt-3 font-mono text-[11px]">{smerLabel(s)}</span>
      ),
    },
    {
      id: "status",
      header: "STATUS",
      cell: () => (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono tracking-widest text-primary-300 bg-primary-300/10 px-2 py-0.5">
          {tAdmin("fm.students.pending.tab").toUpperCase()}
        </span>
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
            <div className="min-w-0">
              <p className="font-semibold text-txt-1 text-[13px]">
                {s.firstName} {s.lastName}
              </p>
              <p className="font-mono text-[11px] text-txt-3 truncate">{s.email}</p>
              {s.smer && (
                <p className="font-mono text-[10px] text-txt-4 mt-0.5">{smerLabel(s)}</p>
              )}
            </div>
            <span className="text-[10px] font-mono text-primary-300 shrink-0">
              {tAdmin("fm.students.pending.tab").toUpperCase()}
            </span>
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

