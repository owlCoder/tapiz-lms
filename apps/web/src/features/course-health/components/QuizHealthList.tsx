import { useState } from "react";
import { Activity, Badge, EmptyState, Surface } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SignalBadge } from "./SignalBadge";

const PAGE_SIZE = 3;

export function QuizHealthList({ quizzes }: { quizzes: CourseHealthResult["quizzes"] }) {
  const { t } = useTranslation("analytics");
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(quizzes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleQuizzes = quizzes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  return (
    <Surface radius="xl" padding="none" className="overflow-hidden border-border/60">
      <div className="border-b border-border/60 p-5">
        <div className="flex items-center gap-3"><Activity size={19} className="text-signal-400" /><div className="min-w-0 flex-1"><h2 className="font-semibold text-txt-1">{t("courseHealth.quizzes.title")}</h2><p className="text-xs-plus text-txt-3">{t("courseHealth.quizzes.subtitle")}</p></div><Badge variant="muted">{quizzes.length}</Badge></div>
      </div>
      {quizzes.length === 0 ? <div className="p-5"><EmptyState size="compact" glyph="knowledge" surface={false} message={t("courseHealth.quizzes.empty")} /></div> : (
        <div className="grid gap-3 p-4">
          {visibleQuizzes.map((item) => (
            <div key={item.quizId} className="space-y-3 rounded-xl border border-border/50 bg-ink-100/45 p-4 transition hover:border-signal-400/25 hover:bg-ink-100/75">
              <p className="text-sm font-semibold text-txt-1">{item.title}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: t("courseHealth.quizzes.abandonment"), value: item.abandonmentPercent, detail: item.abandonmentPercent === null ? t("courseHealth.common.noSample") : t("courseHealth.quizzes.attemptSample", { abandoned: item.abandonedAttempts, started: item.startedAttempts, percent: item.abandonmentPercent }), status: item.abandonmentStatus, color: "var(--color-primary-300)" },
                  { label: t("courseHealth.quizzes.wrongAnswers"), value: item.wrongAnswerPercent, detail: item.wrongAnswerPercent === null ? t("courseHealth.common.noSample") : t("courseHealth.quizzes.answerSample", { wrong: item.wrongAnswers, answered: item.answeredQuestions, percent: item.wrongAnswerPercent }), status: item.wrongAnswerStatus, color: "var(--color-warn)" },
                ].map((metric) => <div key={metric.label} className="rounded-xl bg-ink-200/70 p-3"><div className="flex items-start justify-between gap-3"><div><p className="text-xs-plus font-semibold text-txt-2">{metric.label}</p><p className="mt-1 text-xs text-txt-4">{metric.detail}</p></div><SignalBadge status={metric.status} /></div><div className="mt-3 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-300"><span className="block h-full rounded-full transition-all duration-700" style={{ width: `${metric.value ?? 3}%`, background: metric.color }} /></div><span className="font-mono text-2xs text-txt-3">{metric.value == null ? "—" : `${metric.value}%`}</span></div></div>)}
              </div>
            </div>
          ))}
          {totalPages > 1 ? <Pagination page={safePage} totalPages={totalPages} totalItems={quizzes.length} pageSize={PAGE_SIZE} onChange={setPage} /> : null}
        </div>
      )}
    </Surface>
  );
}
