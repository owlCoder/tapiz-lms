import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "../../services/knowledgeService";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../../shared/components/icons";
import { Bar } from "react-chartjs-2";
import type { StudentAttemptRowDto } from "../../models/Quiz";
import { QuizQuestionStats } from "./QuizQuestionStats";

function AttemptAnswerPanel({ attemptId, onClose }: { attemptId: number; onClose: () => void }) {
  const { t } = useTranslation("knowledge");
  const { data, isLoading } = useQuery({
    queryKey: qk.quizAttemptResultAssistant(attemptId),
    queryFn: () => quizService.getAttemptResultForAssistant(attemptId).then(r => r.data),
  });

  return (
    <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}>
      <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: "1px solid var(--color-border-hi)" }}>
        <div className="flex items-center gap-2">
          <Icon.CheckSquare size={13} style={{ color: "var(--color-primary-300)" }} />
          <span className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>
            {t("quiz.colReview")}
            {data && (
              <span className="ml-2 font-mono font-normal" style={{ color: data.percentage >= 50 ? "var(--color-good)" : "var(--color-warn)" }}>
                {data.score}/{data.maxScore} bod. ({data.percentage}%)
              </span>
            )}
          </span>
        </div>
        <button onClick={onClose} style={{ color: "var(--color-txt-4)" }}>
          <Icon.X size={13} />
        </button>
      </div>

      {isLoading && (
        <div className="p-4 space-y-2 animate-pulse">
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      )}

      {data && !data.answers && (
        <p className="text-xs text-center py-4" style={{ color: "var(--color-txt-4)" }}>
          Odgovori nisu sačuvani za ovaj pokušaj.
        </p>
      )}

      {data?.answers && (
        <div className="p-3 space-y-2">
          {data.answers.map((a, i) => (
            <div
              key={a.questionId}
              className="px-3 py-2 space-y-1"
              style={{
                background: "var(--color-ink-300)",
                borderLeft: `3px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                border: `1px solid ${a.isCorrect ? "rgba(77,214,163,0.2)" : "rgba(255,122,77,0.2)"}`
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <span
                    className="shrink-0 mt-0.5 flex items-center justify-center w-4 h-4 rounded-full"
                    style={{ background: a.isCorrect ? "var(--color-good)" : "var(--color-warn)" }}
                  >
                    {a.isCorrect
                      ? <Icon.Check size={9} style={{ color: "black" }} />
                      : <Icon.X size={9} style={{ color: "black" }} />
                    }
                  </span>
                  <p className="text-xs" style={{ color: "var(--color-txt-1)" }}>
                    {i + 1}. {a.questionText}
                  </p>
                </div>
                <span
                  className="text-[10px] font-mono shrink-0 px-1.5 py-0.5"
                  style={{
                    color: a.isCorrect ? "var(--color-good)" : "var(--color-warn)",
                    border: `1px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                    background: a.isCorrect ? "rgba(77,214,163,0.08)" : "rgba(255,122,77,0.08)",
                  }}
                >
                  {a.isCorrect ? `+${a.earnedPoints}` : `0/${a.points}`} bod.
                </span>
              </div>
              {a.explanation && (
                <p className="text-[11px] pl-6 italic" style={{ color: "var(--color-txt-3)" }}>{a.explanation}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
  indexLabel: string;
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
        indexLabel: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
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
  const { t } = useTranslation("knowledge");
  const [activeTab, setActiveTab] = useState<"submissions" | "question-stats">("submissions");
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null);
  const [viewAttemptId, setViewAttemptId] = useState<number | null>(null);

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

      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {([
          { id: "submissions" as const, label: "Predaje", icon: <Icon.FileText size={13} /> },
          { id: "question-stats" as const, label: "Statistike pitanja", icon: <Icon.BarChart size={13} /> },
        ]).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "question-stats" && <QuizQuestionStats quizId={quizId} />}

      {activeTab === "submissions" && <>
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

      {data.totalSubmissions > 0 && (() => {
        const tickColor = getComputedStyle(document.documentElement).getPropertyValue("--color-txt-4").trim() || "#888";
        const gridColor = getComputedStyle(document.documentElement).getPropertyValue("--color-border-hi").trim() || "rgba(255,255,255,0.08)";
        return (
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
                    y: { beginAtZero: true, ticks: { stepSize: 1, color: tickColor }, grid: { color: gridColor } },
                    x: { ticks: { color: tickColor }, grid: { display: false } },
                  },
                }}
              />
            </div>
          </div>
        );
      })()}

      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-txt-3)" }}>
          Predaje studenata ({data.totalSubmissions})
        </p>

        {groups.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "var(--color-txt-4)" }}>Nema predaja.</p>
        ) : (
          <div style={{ border: "1px solid var(--color-border-hi)", overflow: "hidden" }}>
            {/* Header */}
            <div
              className="hidden md:grid text-[10px] font-semibold uppercase tracking-wide px-3 py-2"
              style={{
                gridTemplateColumns: "20px 1fr 160px 80px 60px 130px 28px",
                gap: "0 12px",
                color: "var(--color-txt-4)",
                background: "var(--color-ink-300)",
                borderBottom: "1px solid var(--color-border-hi)",
              }}
            >
              <span />
              <span>{t("quiz.colStudent")}</span>
              <span>{t("quiz.colIndex")}</span>
              <span>{t("quiz.colPoints")}</span>
              <span>%</span>
              <span>{t("quiz.colSubmitted")}</span>
              <span />
            </div>

            {groups.map((g, gi) => {
              const isExpanded = expandedStudentId === g.studentId;
              const hasMultiple = g.attempts.length > 1;
              return (
                <div key={g.studentId}>
                  {/* Student summary row */}
                  <div
                    className="grid px-3 py-2.5 text-xs"
                    style={{
                      gridTemplateColumns: "20px 1fr 160px 80px 60px 130px 28px",
                      gap: "0 12px",
                      alignItems: "center",
                      borderTop: gi > 0 ? "1px solid var(--color-border-hi)" : undefined,
                      cursor: hasMultiple ? "pointer" : "default",
                    }}
                    onClick={() => hasMultiple && setExpandedStudentId(isExpanded ? null : g.studentId)}
                  >
                    <span className="flex items-center justify-center">
                      {hasMultiple && (
                        <Icon.ChevronRight
                          size={12}
                          style={{
                            color: "var(--color-txt-4)",
                            transform: isExpanded ? "rotate(90deg)" : "none",
                            transition: "transform 0.15s",
                          }}
                        />
                      )}
                    </span>
                    <span className="font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>
                      {g.studentName}
                    </span>
                    <span
                      className="font-mono text-[10px]"
                      style={{
                        color: "var(--color-primary-300)",
                        background: "rgba(94,231,255,0.08)",
                        border: "1px solid rgba(94,231,255,0.25)",
                        padding: "1px 6px",
                        display: "inline-flex",
                        width: "fit-content",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {g.indexLabel}
                    </span>
                    <span className="font-mono" style={{ color: "var(--color-txt-1)" }}>
                      {g.best.submittedAt ? `${g.best.score ?? 0} / ${g.best.maxScore ?? 0}` : "—"}
                    </span>
                    <span className="font-semibold" style={{ color: "var(--color-good)" }}>
                      {pct(g.best.score, g.best.maxScore)}
                    </span>
                    <span style={{ color: hasMultiple ? "var(--color-primary-300)" : "var(--color-txt-3)" }}>
                      {hasMultiple ? `${g.attempts.length} pokušaja` : formatDate(g.best.submittedAt)}
                    </span>
                    {/* Pregled dugme za jedini/best pokušaj */}
                    {!hasMultiple && g.best.submittedAt && (
                      <button
                        onClick={e => { e.stopPropagation(); setViewAttemptId(viewAttemptId === g.best.attemptId ? null : g.best.attemptId); }}
                        title={t("quiz.colReview")}
                        style={{
                          color: viewAttemptId === g.best.attemptId ? "var(--color-primary-300)" : "var(--color-txt-4)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}
                      >
                        <Icon.FileText size={13} />
                      </button>
                    )}
                    {hasMultiple && <span />}
                  </div>

                  {/* Attempt detail panel for single-attempt student */}
                  {!hasMultiple && viewAttemptId === g.best.attemptId && (
                    <AttemptAnswerPanel attemptId={g.best.attemptId} onClose={() => setViewAttemptId(null)} />
                  )}

                  {/* Expanded per-attempt rows */}
                  {isExpanded && hasMultiple && (
                    <div style={{ borderTop: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}>
                      {g.attempts.map((a, ai) => (
                        <div key={a.attemptId}>
                          <div
                            className="grid px-3 py-2 text-xs"
                            style={{
                              gridTemplateColumns: "20px 1fr 160px 80px 60px 130px 28px",
                              gap: "0 12px",
                              alignItems: "center",
                              borderTop: ai > 0 ? "1px solid var(--color-border-hi)" : undefined,
                            }}
                          >
                            <span style={{ borderLeft: "2px solid rgba(94,231,255,0.35)", height: "100%", display: "block" }} />
                            <span style={{ color: "var(--color-txt-3)", paddingLeft: 8 }}>Pokušaj {ai + 1}</span>
                            <span />
                            <span className="font-mono" style={{ color: "var(--color-txt-2)" }}>
                              {a.submittedAt ? `${a.score ?? 0} / ${a.maxScore ?? 0}` : "—"}
                            </span>
                            <span className="font-semibold" style={{ color: "var(--color-good)" }}>
                              {pct(a.score, a.maxScore)}
                            </span>
                            <span style={{ color: "var(--color-txt-4)" }}>
                              {formatDate(a.submittedAt)}
                            </span>
                            {a.submittedAt && (
                              <button
                                onClick={() => setViewAttemptId(viewAttemptId === a.attemptId ? null : a.attemptId)}
                                title={t("quiz.colReview")}
                                style={{
                                  color: viewAttemptId === a.attemptId ? "var(--color-primary-300)" : "var(--color-txt-4)",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                }}
                              >
                                <Icon.FileText size={13} />
                              </button>
                            )}
                          </div>
                          {viewAttemptId === a.attemptId && (
                            <AttemptAnswerPanel attemptId={a.attemptId} onClose={() => setViewAttemptId(null)} />
                          )}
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
      </>}
    </div>
  );
}
