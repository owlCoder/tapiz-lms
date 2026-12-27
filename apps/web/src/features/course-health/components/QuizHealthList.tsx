import { HelpCircle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { warningsFirst } from "../utils/warningsFirst";
import { HealthColumn } from "./HealthColumn";
import { QuizMetric } from "./QuizMetric";

export function QuizHealthList({ quizzes }: { quizzes: CourseHealthResult["quizzes"] }) {
  const { t } = useTranslation("analytics");

  return (
    <HealthColumn
      title={t("courseHealth.quizzes.title")}
      icon={<HelpCircle size={16} />}
      count={quizzes.length}
      empty={{ title: t("courseHealth.quizzes.empty"), description: t("courseHealth.quizzes.subtitle") }}
    >
      {warningsFirst(quizzes, (item) => item.abandonmentStatus === "warning" || item.wrongAnswerStatus === "warning").map((item) => (
        <li key={item.quizId} className="space-y-2.5 px-4 py-3">
          <p className="text-sm font-semibold wrap-break-word text-txt-1">{item.title}</p>
          <QuizMetric
            label={t("courseHealth.quizzes.abandonment")}
            percent={item.abandonmentPercent}
            status={item.abandonmentStatus}
            detail={item.abandonmentPercent === null ? t("courseHealth.common.noSample") : t("courseHealth.quizzes.attemptSample", { abandoned: item.abandonedAttempts, started: item.startedAttempts, percent: item.abandonmentPercent })}
          />
          <QuizMetric
            label={t("courseHealth.quizzes.wrongAnswers")}
            percent={item.wrongAnswerPercent}
            status={item.wrongAnswerStatus}
            detail={item.wrongAnswerPercent === null ? t("courseHealth.common.noSample") : t("courseHealth.quizzes.answerSample", { wrong: item.wrongAnswers, answered: item.answeredQuestions, percent: item.wrongAnswerPercent })}
          />
        </li>
      ))}
    </HealthColumn>
  );
}
