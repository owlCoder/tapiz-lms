import { useFacultyKpi } from "../../hooks/useFacultyAnalytics";

export function FacultyKpiDashboard() {
  const { data, isLoading } = useFacultyKpi();

  if (isLoading) {
    return <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Učitavanje analitike...</div>;
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard label="Aktivnih asistenata" value={data.totalActiveAssistants} />
        <KpiCard label="Aktivnih studenata"  value={data.totalActiveStudents}   />
        <KpiCard label="Predmeta"            value={data.subjectActivity.length} />
        <KpiCard label="Rizičnih studenata"  value={data.atRiskStudents.length}  />
      </div>

      {data.subjectActivity.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            Aktivnost po predmetima (poslednjih 30 dana)
          </h3>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr style={{ color: "var(--color-txt-3)", borderBottom: "1px solid var(--color-border-lo)" }}>
                <th className="py-2 pr-4 text-left">Predmet</th>
                <th className="py-2 pr-4 text-right">Aktivni kvizovi</th>
                <th className="py-2 text-right">Objave</th>
              </tr>
            </thead>
            <tbody>
              {data.subjectActivity.map((s) => (
                <tr key={s.subjectId} style={{ borderBottom: "1px solid var(--color-border-lo)" }}>
                  <td className="py-2 pr-4" style={{ color: "var(--color-txt-1)" }}>{s.subjectName}</td>
                  <td className="py-2 pr-4 text-right" style={{ color: "var(--color-txt-2)" }}>{s.activeQuizCount}</td>
                  <td className="py-2 text-right"       style={{ color: "var(--color-txt-2)" }}>{s.postCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.atRiskStudents.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            Rizični studenti
          </h3>
          <div className="space-y-1">
            {data.atRiskStudents.map((s) => (
              <div key={`${s.studentId}-${s.subjectId}`} className="flex items-center justify-between text-sm">
                <span style={{ color: "var(--color-txt-1)" }}>{s.studentName}</span>
                <span style={{ color: "var(--color-txt-3)" }}>{s.subjectName} — {s.absences}/{s.totalSessions} izostanaka</span>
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
    <div
      className="rounded p-3"
      style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border-lo)" }}
    >
      <div className="text-2xl font-bold" style={{ color: "var(--color-txt-1)" }}>{value}</div>
      <div className="mt-1 text-xs"       style={{ color: "var(--color-txt-3)" }}>{label}</div>
    </div>
  );
}
