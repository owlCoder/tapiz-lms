import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../shared/queryKeys";
import { InfoBanner } from "@tapizlabs/ui";
import { quizService } from "@tapizlabs/sdk/knowledge";
import {
  QuestionStatsEmptyState,
  QuestionStatsTable,
  QuizQuestionStatsSkeleton,
  type QuizQuestionStatsProps,
} from "./quiz-question-stats";

export function QuizQuestionStats({ quizId, compact = false }: QuizQuestionStatsProps) {
  const { t } = useTranslation("knowledge");
  const { data, isLoading } = useQuery({
    queryKey: qk.quizQuestionStats(quizId),
    queryFn: () => quizService.getQuestionStats(quizId).then((response) => response.data),
  });

  if (isLoading) {
    return <QuizQuestionStatsSkeleton />;
  }

  if (!data) {
    return null;
  }

  if (data.totalAttempts === 0 || data.questions.length === 0) {
    return <QuestionStatsEmptyState />;
  }

  const suspectCount = data.questions.filter((q) => q.suspectFlag).length;

  return (
    <div className="space-y-4">
      <p className="text-xs text-txt-4">{t("quiz.qstats.basedOn", {
        count: data.totalAttempts,
        minimum: data.minimumResponses,
      })}</p>

      {suspectCount > 0 && (
        <InfoBanner
          variant="warn"
          text={t(`quiz.qstats.suspect_${suspectCount === 1 ? "one" : "other"}`, { count: suspectCount })}
        />
      )}

      <QuestionStatsTable questions={data.questions} compact={compact} />
    </div>
  );
}
