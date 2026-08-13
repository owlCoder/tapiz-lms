import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { QuizCard, StudentQuizViewEmpty, StudentQuizViewSkeleton } from "./student-quiz-view";
import { Pagination } from "../../../../../shared/components/shared/Pagination";

const QUIZZES_PAGE_SIZE = 6;

interface StudentQuizViewProps {
  subjectId: number;
}

export function StudentQuizView({ subjectId }: StudentQuizViewProps) {
  const [openQuizId, setOpenQuizId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then((response) => response.data.data),
  });

  if (isLoading) return <StudentQuizViewSkeleton />;

  const visibleQuizzes = quizzes.filter((quiz) => quiz.status !== "draft");
  if (visibleQuizzes.length === 0) return <StudentQuizViewEmpty />;

  const totalPages = Math.ceil(visibleQuizzes.length / QUIZZES_PAGE_SIZE);
  const pagedQuizzes = visibleQuizzes.slice((page - 1) * QUIZZES_PAGE_SIZE, page * QUIZZES_PAGE_SIZE);

  return (
    <div className="space-y-3">
      {pagedQuizzes.map((quiz) => (
        <QuizCard
          key={quiz.id}
          quiz={quiz}
          isOpen={openQuizId === quiz.id}
          onToggleOpen={() => setOpenQuizId((currentId) => (currentId === quiz.id ? null : quiz.id))}
        />
      ))}
      {totalPages > 1 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={visibleQuizzes.length}
          pageSize={QUIZZES_PAGE_SIZE}
          onChange={(nextPage) => {
            setOpenQuizId(null);
            setPage(nextPage);
          }}
        />
      ) : null}
    </div>
  );
}
