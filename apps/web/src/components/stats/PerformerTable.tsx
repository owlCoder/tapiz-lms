import type { AttendanceStats } from "../../models/AttendanceStats";
import { SectionTitle } from "../shared/SectionTitle";
import { Icons } from "../icons/LayoutIcons";

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export function PerformerTable({ stats }: { stats: AttendanceStats }) {
  if (stats.perStudent.length === 0) return null;

  const sorted = [...stats.perStudent].map((s) => ({
    ...s, count: parseInt(s.count), ratio: pct(parseInt(s.count), stats.totalSessions),
  })).sort((a, b) => b.ratio - a.ratio);

  const top = sorted.slice(0, 5);
  const bottom = sorted.slice(-5).reverse();

  type Row = typeof sorted[0];
  const Row = ({ s, rank, good }: { s: Row; rank: number; good: boolean }) => (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${good ? "bg-emerald-100 text-emerald-700" : "bg-red-50 text-red-500"}`}>{rank}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{s.lastName} {s.firstName}</p>
        <p className="text-xs text-gray-400 font-mono">
          <span className="px-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">{s.smer}</span>
          {s.indexNumber}<span className="text-gray-400">/{s.enrollmentYear}</span>
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${good ? "text-emerald-600" : "text-red-500"}`}>{s.ratio}%</p>
        <p className="text-xs text-gray-400">{s.count}/{stats.totalSessions}</p>
      </div>
    </div>
  );

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="card">
        <SectionTitle><span className="flex items-center gap-1.5">{Icons.barChart} Najprisutniji studenti</span></SectionTitle>
        {top.map((s, i) => <Row key={s.indexNumber} s={s} rank={i + 1} good />)}
      </div>
      <div className="card">
        <SectionTitle><span className="flex items-center gap-1.5">{Icons.users} Često odsutni studenti</span></SectionTitle>
        {bottom.map((s, i) => <Row key={s.indexNumber} s={s} rank={i + 1} good={false} />)}
      </div>
    </div>
  );
}
