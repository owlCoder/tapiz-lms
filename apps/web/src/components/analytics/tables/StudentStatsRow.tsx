import { Row } from "../../../types/StatsRow";
import { StatusBadge } from "./../StatusBadge";

export function StudentStatsRow({
  student,
  index,
  totalSessions,
  animationDelay,
}: {
  student: Row;
  index: number;
  totalSessions: number;
  animationDelay: number;
}) {
  const ok = student.status === "Ispunio";
  const warn = student.status === "Rizik";

  const ratioColor = ok
    ? "var(--color-primary-700)"
    : warn
    ? "#d97706"
    : "#dc2626";

  return (
    <>
      {/* ---------------- Mobile Card ---------------- */}
      <div
        className="block md:hidden border-b border-gray-200 p-4 space-y-3 hover:bg-gray-50/70 transition-all"
        style={{
          animation: "var(--animate-slide-in-right)",
          animationDelay: `${animationDelay}ms`,
        }}
      >
        <div className="flex items-start justify-between">
          <div>
             <span className="px-1.5 dark:-ml-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold">
                {student.smer} {student.indexNumber}/{student.enrollmentYear}
              </span>
           

            <div className="mt-1">
              <div className="font-medium text-gray-900 mt-1">
              {student.lastName} {student.firstName}
            </div>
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

      {/* ---------------- Desktop Row ---------------- */}
      <tr
  className={`
    hidden md:table-row
    ${index % 2 === 0 ? "bg-white" : "bg-gray-50/60"}
    hover:bg-gray-50/80
    transition-all duration-150
  `}
  style={{
    animation: "var(--animate-slide-in-right)",
    animationDelay: `${animationDelay}ms`,
  }}
>

        {/* Redni broj */}
        <td className="px-4 py-3 text-gray-400 text-xs">
          {index + 1}
        </td>

        {/* Ime i prezime */}
        <td className="px-4 py-3 font-medium text-gray-900">
          {student.lastName} {student.firstName}
        </td>

        {/* Indeks */}
        <td className="px-4 py-3 font-mono text-gray-500 text-xs">
          <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold">
            {student.smer} {student.indexNumber}/{student.enrollmentYear}
          </span>
        </td>

        {/* Prisustva */}
        <td className="px-4 py-3">
          <span className="text-xs text-gray-500 font-mono">
            {student.count}/{totalSessions}
          </span>
        </td>

        {/* Procenat */}
        <td
          className="px-4 py-3 font-mono text-xs font-semibold"
          style={{ color: ratioColor }}
        >
          {student.ratio}%
        </td>

        {/* Status */}
        <td className="px-4 py-3">
          <StatusBadge status={student.status} />
        </td>
      </tr>
    </>
  );
}
