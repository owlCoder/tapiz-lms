import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "../../services/knowledgeService";
import {
  QuestionStatsEmptyState,
  QuestionStatsTable,
  QuizQuestionStatsSkeleton,
  type QuizQuestionStatsProps,
} from "./quiz-question-stats";

export function QuizQuestionStats({ quizId }: QuizQuestionStatsProps) {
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

  return (
    <div className="space-y-4">
      <p className="text-xs text-txt-4">{t("quiz.qstats.basedOn", { count: data.totalAttempts })}</p>

      <QuestionStatsTable questions={data.questions} />
    </div>
  );
}
