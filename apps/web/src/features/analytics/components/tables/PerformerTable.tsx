// Ranked table of top-attending students with medal icons.
import { useTranslation } from "react-i18next";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { pct } from "../../../../utils/math";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { AllPresentState } from "../../../../shared/components/shared/AllPresentState";
import { SectionTitle } from "../../../../shared/components/shared/SectionTitle";
import { Icons } from "../../../../shared/components/icons/LayoutIcons";


interface Props {
  stats: AttendanceStats;
  absenceThreshold: number;
}

export function PerformerTable({ stats, absenceThreshold }: Props) {
  const { t } = useTranslation("analytics");
  if (stats.perStudent.length === 0) return null;

  const sorted = [...stats.perStudent].map((s) => ({
    ...s,
    count: parseInt(s.count),
    ratio: pct(parseInt(s.count), stats.totalSessions),
    absences: stats.totalSessions - parseInt(s.count),
  }));

  const passing = sorted
    .filter((s) => s.absences <= absenceThreshold)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 5);

  const failing = sorted
    .filter((s) => s.absences > absenceThreshold)
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, 5);

  type Row = typeof sorted[0];
  const TableRow = ({ s, rank, good }: { s: Row; rank: number; good: boolean }) => (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-0">
      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${good ? "bg-primary-100 text-primary-700" : "bg-red-50 text-red-500"}`}>{rank}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{s.lastName} {s.firstName}</p>
        <p className="text-xs text-gray-400 font-mono">
          <span className={`${good ? "bg-primary-100 text-primary-700" : "bg-red-50 text-red-500"} px-1 py-0.5 rounded text-xs font-semibold mr-1`}>{s.smer} 
          {s.indexNumber}/{s.enrollmentYear}</span>
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${good ? "text-primary-600" : "text-red-500"}`}>{s.ratio}%</p>
        <p className="text-xs text-gray-400">{s.count}/{stats.totalSessions}</p>
      </div>
    </div>
  );

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="card">
        <SectionTitle><span className="flex items-center gap-1.5">{Icons.barChart} {t("performer.topStudents")}</span></SectionTitle>
        {passing.length > 0
          ? passing.map((s, i) => <TableRow key={s.indexNumber + s.enrollmentYear + s.smer} s={s} rank={i + 1} good />)
          : <NoStudentsState message={t("performer.noStudentsNorm", { threshold: absenceThreshold })} className="py-4" />
        }
      </div>
      <div className="card">
        <SectionTitle><span className="flex items-center gap-1.5">{Icons.users} {t("performer.bottomStudents")}</span></SectionTitle>
        {failing.length > 0
          ? failing.map((s, i) => <TableRow key={s.indexNumber + s.enrollmentYear + s.smer} s={s} rank={i + 1} good={false} />)
          : <AllPresentState message={t("performer.allPresentNorm", { threshold: absenceThreshold })} className="py-4" />
        }
      </div>
    </div>
  );
}
