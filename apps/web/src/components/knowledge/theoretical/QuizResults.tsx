import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../hooks/queryKeys";
import { quizService } from "../../../services/knowledgeService";
import { Spinner } from "../../ui/feedback/Spinner";
import * as Icon from "../../icons";
import { Bar } from "react-chartjs-2";

interface Props {
  quizId: number;
  quizTitle: string;
}

function pct(score: number | null, max: number | null) {
  if (score === null || !max) return "—";
  return `${Math.round((score / max) * 100)}%`;
}

export function QuizResults({ quizId, quizTitle }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: qk.quizResults(quizId),
    queryFn: () => quizService.getResults(quizId).then(r => r.data),
  });

  if (isLoading) return <div className="py-8 flex justify-center"><Spinner /></div>;
  if (!data) return null;

  const chartData = {
    labels: data.distribution.map(d => d.range),
    datasets: [{
      label: "Broj studenata",
      data: data.distribution.map(d => d.count),
      backgroundColor: "rgba(94,231,255,0.3)",
      borderColor: "rgba(94,231,255,0.8)",
      borderWidth: 1,
    }],
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-txt-1)" }}>{quizTitle}</h3>
        <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>Rezultati kviza</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Predaja", value: data.totalSubmissions },
          { label: "Prosek", value: data.avgScore !== null ? data.avgScore.toFixed(1) : "—" },
          { label: "Maks. bodova", value: data.maxPossible },
        ].map(s => (
          <div key={s.label} className="px-4 py-3 text-center" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
            <p className="text-2xl font-bold" style={{ color: "var(--color-primary-300)" }}>{s.value}</p>
            <p className="text-xs mt-1" style={{ color: "var(--color-txt-4)" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Distribution chart */}
      {data.totalSubmissions > 0 && (
        <div className="p-4" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: "var(--color-txt-3)" }}>Raspodela poena</p>
          <div style={{ height: 160 }}>
            <Bar
              data={chartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, ticks: { stepSize: 1, color: "var(--color-txt-4)" as string }, grid: { color: "rgba(255,255,255,0.05)" } },
                  x: { ticks: { color: "var(--color-txt-4)" as string }, grid: { display: false } },
                },
              }}
            />
          </div>
        </div>
      )}

      {/* Submissions table */}
      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-txt-3)" }}>Predaje studenata</p>
        {data.submissions.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "var(--color-txt-4)" }}>Nema predaja.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--color-border-hi)" }}>
                  {["Student", "Broj indeksa", "Poeni", "Procenat", "Predata"].map(h => (
                    <th key={h} className="text-left px-3 py-2 font-semibold" style={{ color: "var(--color-txt-3)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.submissions.map((s, i) => (
                  <tr
                    key={s.attemptId}
                    style={{ borderBottom: "1px solid var(--color-border-hi)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}
                  >
                    <td className="px-3 py-2" style={{ color: "var(--color-txt-1)" }}>{s.studentName}</td>
                    <td className="px-3 py-2 font-mono" style={{ color: "var(--color-txt-3)" }}>{s.indexNumber}</td>
                    <td className="px-3 py-2" style={{ color: "var(--color-txt-1)" }}>
                      {s.submittedAt ? `${s.score ?? 0} / ${s.maxScore ?? 0}` : <span style={{ color: "var(--color-txt-4)" }}>U toku</span>}
                    </td>
                    <td className="px-3 py-2" style={{ color: "var(--color-good)" }}>
                      {pct(s.score, s.maxScore)}
                    </td>
                    <td className="px-3 py-2" style={{ color: "var(--color-txt-4)" }}>
                      {s.submittedAt ? new Date(s.submittedAt).toLocaleString("sr-RS") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
