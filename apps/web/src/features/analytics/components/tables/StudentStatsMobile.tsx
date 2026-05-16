// Mobile card layout for a single student attendance row.
import { Row } from "../../../../shared/types/StatsRow";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export function StudentStatsMobile({
  rows,
  totalSessions,
}: {
  rows: Row[];
  totalSessions: number;
}) {
  return (
    <div className="block md:hidden">
      {rows.map((student, index) => {
        const ok = student.status === "Ispunio";
        const warn = student.status === "Rizik";

        const ratioColor = ok
          ? "var(--color-primary-700)"
          : warn
          ? "#d97706"
          : "#dc2626";

        const cardBg =
          index % 2 === 0 ? "bg-white" : "bg-gray-50";

        return (
          <div
            key={index}
            className={`${cardBg} border-b border-gray-200 p-4 space-y-3 hover:bg-gray-50/70 transition-all`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs -ml-1 font-semibold">
                  {student.smer} {student.indexNumber}/{student.enrollmentYear}
                </span>

                <div className="font-medium text-gray-900 mt-1">
                  {student.lastName} {student.firstName}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
              <div>
                <div className="text-gray-400">Prisustva</div>
                <div className="font-mono text-gray-600">
                  {student.count}/{totalSessions}
                </div>
              </div>

              <div>
                <div className="text-gray-400">Procenat</div>
                <div
                  className="font-semibold font-mono"
                  style={{ color: ratioColor }}
                >
                  {student.ratio}%
                </div>
              </div>

              <div>
                <div className="text-gray-400">Status</div>
                <StatusBadge status={student.status} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
