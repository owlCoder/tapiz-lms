import { EmptyState } from "@tapizlabs/ui";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { SubjectRow } from "../../../../features/dashboard";
import { Table } from "@tapizlabs/ui";
import type { SubjectReport } from "../../../../shared/models/SubjectReport";

interface SubjectOverviewCardProps {
  title: string;
  kicker: string;
  emptyMessage: string;
  subjectColumnLabel: string;
  sessionsColumnLabel: string;
  avgColumnLabel: string;
  reports: SubjectReport[];
  totalItems: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isAtRisk?: (report: SubjectReport) => boolean;
}

export function SubjectOverviewCard({
  title,
  kicker,
  emptyMessage,
  subjectColumnLabel,
  sessionsColumnLabel,
  avgColumnLabel,
  reports,
  totalItems,
  page,
  totalPages,
  pageSize,
  onPageChange,
  isAtRisk,
}: SubjectOverviewCardProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-border px-4.5 py-3.5">
        <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
          <Table size={16} />
        </div>
        <div>
          <div className="font-display text-sm font-semibold text-txt-1">{title}</div>
          <div className="kicker mt-0.5 text-txt-3">{kicker}</div>
        </div>
      </div>
      {totalItems === 0 ? (
        <div className="px-4.5 py-3.5">
          <EmptyState glyph="attendance" icon={<Table size={24} />} message={emptyMessage} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[1fr_90px_60px] border-b border-border px-4.5">
            {[
              { label: subjectColumnLabel, align: "" },
              { label: sessionsColumnLabel, align: "text-right" },
              { label: avgColumnLabel, align: "text-right" },
            ].map(({ label, align }) => (
              <div key={label} className={`kicker py-2 text-txt-4 ${align}`}>{label}</div>
            ))}
          </div>
          <div className="flex-1 px-4.5 pb-2">
            {reports.map((report) => (
              <SubjectRow
                key={report.subjectId}
                name={report.subjectName}
                code={report.subjectCode ?? ""}
                terms={report.totalSessions}
                pct={Math.round(report.avgAttendancePct)}
                enrolled={report.enrolledCount}
                isAtRisk={isAtRisk ? isAtRisk(report) : false}
              />
            ))}
          </div>
          <div className="px-4.5 pb-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={onPageChange}
              totalItems={totalItems}
              pageSize={pageSize}
            />
          </div>
        </>
      )}
    </div>
  );
}
