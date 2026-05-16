import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../hooks/queryKeys";
import { quizService } from "../../../services/knowledgeService";
import { Skeleton } from "../../ui/skeleton/Skeleton";
import * as Icon from "../../icons";
import { Bar } from "react-chartjs-2";
import type { StudentAttemptRowDto } from "../../../models/knowledge/Quiz";

interface Props {
  quizId: number;
  quizTitle: string;
}

function pct(score: number | null, max: number | null) {
  if (score === null || !max) return "—";
  return `${Math.round((score / max) * 100)}%`;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS");
}

function SkeletonQuizResults() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-1.5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map(i => (
          <div key={i} className="px-4 py-3 text-center" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
            <Skeleton className="h-8 w-12 mx-auto mb-1" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
        ))}
      </div>
      <div className="p-4" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
        <Skeleton className="h-3 w-28 mb-3" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

interface StudentGroup {
  studentId: number;
  studentName: string;
  indexNumber: string;
  attempts: StudentAttemptRowDto[];
  best: StudentAttemptRowDto;
}

function groupByStudent(submissions: StudentAttemptRowDto[]): StudentGroup[] {
  const map = new Map<number, StudentGroup>();
  for (const s of submissions) {
    if (!map.has(s.studentId)) {
      map.set(s.studentId, {
        studentId: s.studentId,
        studentName: s.studentName,
        indexNumber: s.indexNumber,
        attempts: [],
        best: s,
      });
    }
    const g = map.get(s.studentId)!;
    g.attempts.push(s);
    if ((s.score ?? 0) > (g.best.score ?? 0)) g.best = s;
  }
  return Array.from(map.values()).sort((a, b) => (b.best.score ?? 0) - (a.best.score ?? 0));
}

export function QuizResults({ quizId, quizTitle }: Props) {
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: qk.quizResults(quizId),
    queryFn: () => quizService.getResults(quizId).then(r => r.data),
  });

  if (isLoading) return <SkeletonQuizResults />;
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

  const groups = groupByStudent(data.submissions);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-txt-1)" }}>{quizTitle}</h3>
        <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>Rezultati kviza</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Studenata", value: groups.length },
          { label: "Prosek", value: data.avgScore !== null ? data.avgScore.toFixed(1) : "—" },
          { label: "Maks. bodova", value: data.maxPossible },
        ].map(s => (
          <div key={s.label} className="px-4 py-3 text-center" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
            <p className="text-2xl font-bold" style={{ color: "var(--color-primary-300)" }}>{s.value}</p>
            <p className="text-xs mt-1" style={{ color: "var(--color-txt-4)" }}>{s.label}</p>
          </div>
        ))}
      </div>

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

      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-txt-3)" }}>
          Predaje studenata ({data.totalSubmissions})
        </p>
        {groups.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "var(--color-txt-4)" }}>Nema predaja.</p>
        ) : (
          <div className="space-y-1">
            {groups.map(g => {
              const isExpanded = expandedStudentId === g.studentId;
              const hasMultiple = g.attempts.length > 1;
              return (
                <div
                  key={g.studentId}
                  style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
                >
                  {/* Student row */}
                  <div
                    className="flex items-center gap-3 px-3 py-2.5"
                    style={{ cursor: hasMultiple ? "pointer" : "default" }}
                    onClick={() => hasMultiple && setExpandedStudentId(isExpanded ? null : g.studentId)}
                  >
                    {hasMultiple && (
                      <Icon.ChevronRight
                        size={13}
                        style={{
                          color: "var(--color-txt-4)",
                          transform: isExpanded ? "rotate(90deg)" : "none",
                          transition: "transform 0.15s",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div className={`flex-1 min-w-0 grid gap-x-4 text-xs ${hasMultiple ? "" : "pl-[21px]"}`}
                      style={{ gridTemplateColumns: "1fr 100px 80px 80px 130px" }}>
                      <span className="font-medium truncate" style={{ color: "var(--color-txt-1)" }}>{g.studentName}</span>
                      <span className="font-mono" style={{ color: "var(--color-txt-3)" }}>{g.indexNumber}</span>
                      <span style={{ color: "var(--color-txt-1)" }}>
                        {g.best.submittedAt ? `${g.best.score ?? 0} / ${g.best.maxScore ?? 0}` : "—"}
                      </span>
                      <span style={{ color: "var(--color-good)" }}>
                        {pct(g.best.score, g.best.maxScore)}
                      </span>
                      <span style={{ color: "var(--color-txt-4)" }}>
                        {hasMultiple
                          ? <span style={{ color: "var(--color-primary-300)" }}>{g.attempts.length} pokušaja</span>
                          : formatDate(g.best.submittedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Expanded attempts */}
                  {isExpanded && hasMultiple && (
                    <div style={{ borderTop: "1px solid var(--color-border-hi)" }}>
                      {g.attempts.map((a, i) => (
                        <div
                          key={a.attemptId}
                          className="flex items-center gap-3 px-3 py-2"
                          style={{
                            background: "var(--color-ink-400)",
                            borderTop: i > 0 ? "1px solid var(--color-border-hi)" : undefined,
                          }}
                        >
                          <span className="w-[21px] shrink-0" />
                          <div className="flex-1 min-w-0 grid gap-x-4 text-xs"
                            style={{ gridTemplateColumns: "1fr 100px 80px 80px 130px" }}>
                            <span style={{ color: "var(--color-txt-4)" }}>Pokušaj {i + 1}</span>
                            <span />
                            <span style={{ color: "var(--color-txt-1)" }}>
                              {a.submittedAt ? `${a.score ?? 0} / ${a.maxScore ?? 0}` : "—"}
                            </span>
                            <span style={{ color: "var(--color-good)" }}>
                              {pct(a.score, a.maxScore)}
                            </span>
                            <span style={{ color: "var(--color-txt-4)" }}>
                              {formatDate(a.submittedAt)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
