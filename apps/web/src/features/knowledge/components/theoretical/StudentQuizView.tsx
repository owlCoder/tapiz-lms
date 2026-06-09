import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "@tapizlabs/sdk/resources/knowledge/knowledgeService";
import { QuizCard, StudentQuizViewEmpty, StudentQuizViewSkeleton } from "./student-quiz-view";

interface StudentQuizViewProps {
  subjectId: number;
}

export function StudentQuizView({ subjectId }: StudentQuizViewProps) {
  const [openQuizId, setOpenQuizId] = useState<number | null>(null);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then((response) => response.data.data),
  });

  if (isLoading) return <StudentQuizViewSkeleton />;

  const visibleQuizzes = quizzes.filter((quiz) => quiz.status !== "draft");
  if (visibleQuizzes.length === 0) return <StudentQuizViewEmpty />;

  return (
    <div className="space-y-2">
      {visibleQuizzes.map((quiz) => (
        <QuizCard
          key={quiz.id}
          quiz={quiz}
          isOpen={openQuizId === quiz.id}
          onToggleOpen={() => setOpenQuizId((currentId) => (currentId === quiz.id ? null : quiz.id))}
        />
      ))}
    </div>
  );
}
