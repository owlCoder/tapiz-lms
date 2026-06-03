import { useFacultyKpi } from "../../hooks/useFacultyAnalytics";

export function FacultyKpiDashboard() {
  const { data, isLoading } = useFacultyKpi();

  if (isLoading) {
    return <div className="text-sm text-txt-3">Učitavanje analitike...</div>;
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
        <KpiCard label="Aktivnih asistenata" value={data.totalActiveAssistants} />
        <KpiCard label="Aktivnih studenata"  value={data.totalActiveStudents}   />
        <KpiCard label="Predmeta"            value={data.subjectActivity.length} />
        <KpiCard label="Rizičnih studenata"  value={data.atRiskStudents.length}  />
      </div>

      {data.subjectActivity.length > 0 && (
        <div>
          <div className="mb-2 font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">
            Aktivnost po predmetima (poslednjih 30 dana)
          </div>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-txt-3">
                <th className="py-2 pr-4 text-left font-mono text-[10px] tracking-widest uppercase">Predmet</th>
                <th className="py-2 pr-4 text-right font-mono text-[10px] tracking-widest uppercase">Kvizovi</th>
                <th className="py-2 text-right font-mono text-[10px] tracking-widest uppercase">Objave</th>
              </tr>
            </thead>
            <tbody>
              {data.subjectActivity.map((s) => (
                <tr key={s.subjectId} className="border-b border-border">
                  <td className="py-2 pr-4 text-txt-1">{s.subjectName}</td>
                  <td className="py-2 pr-4 text-right text-txt-2">{s.activeQuizCount}</td>
                  <td className="py-2 text-right text-txt-2">{s.postCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.atRiskStudents.length > 0 && (
        <div>
          <div className="mb-2 font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">
            Rizični studenti
          </div>
          <div className="space-y-1">
            {data.atRiskStudents.map((s) => (
              <div key={`${s.studentId}-${s.subjectId}`} className="flex items-center justify-between text-sm">
                <span className="text-txt-1">{s.studentName}</span>
                <span className="text-txt-3">{s.subjectName} — {s.absences}/{s.totalSessions} izostanaka</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-ink-200 p-4">
      <div className="font-display text-2xl font-bold text-txt-1">{value}</div>
      <div className="mt-1 font-mono text-[10px] tracking-widest uppercase text-txt-3">{label}</div>
    </div>
  );
}
