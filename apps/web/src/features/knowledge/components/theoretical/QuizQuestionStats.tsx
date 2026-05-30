import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "../../services/knowledgeService";
import {
  QuestionStatsEmptyState,
  QuestionStatsTable,
  QuizQuestionStatsSkeleton,
  type QuizQuestionStatsProps,
} from "./quiz-question-stats";

export function QuizQuestionStats({ quizId }: QuizQuestionStatsProps) {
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
      <p className="text-xs text-txt-4">
        Na osnovu <span className="font-semibold text-txt-2">{data.totalAttempts}</span> završenih predaja
      </p>

      <QuestionStatsTable questions={data.questions} />
    </div>
  );
}
