import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { qk } from "../../../hooks/queryKeys";
import { quizService } from "../../../services/knowledgeService";
import { Button } from "../../ui/forms/Button";
import { Skeleton } from "../../ui/skeleton/Skeleton";
import * as Icon from "../../icons";

interface Props {
  subjectId: number;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STATUS_COLORS = {
  draft: "var(--color-txt-4)",
  open: "var(--color-good)",
  closed: "var(--color-warn)",
};

const STATUS_LABELS = {
  draft: "Nije otvoren",
  open: "Otvoren",
  closed: "Zatvoren",
};

export function StudentQuizList({ subjectId }: Props) {
  const navigate = useNavigate();

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then(r => r.data),
  });

  if (isLoading) return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-16" /></div>
              <Skeleton className="h-3 w-64" />
            </div>
            <Skeleton className="h-8 w-20 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );

  if (quizzes.length === 0) {
    return (
      <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
        <Icon.CheckSquare size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
        <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema dostupnih kvizova.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {quizzes.map(quiz => (
        <div
          key={quiz.id}
          className="px-4 py-3"
          style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{quiz.title}</p>
                <span
                  className="text-[10px] font-mono px-1.5 py-0.5"
                  style={{
                    color: STATUS_COLORS[quiz.status],
                    border: `1px solid ${STATUS_COLORS[quiz.status]}`,
                    background: `${STATUS_COLORS[quiz.status]}14`,
                  }}
                >
                  {STATUS_LABELS[quiz.status]}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--color-txt-4)" }}>
                <span>{quiz.questionCount} pitanja</span>
                <span>maks. {quiz.maxAttempts} pokušaja</span>
                {quiz.durationMinutes && <span>{quiz.durationMinutes} min</span>}
                <span>Od: {formatDate(quiz.opensAt)}</span>
                <span>Do: {formatDate(quiz.closesAt)}</span>
              </div>
            </div>

            {quiz.status === "open" && (
              <Button
                size="sm"
                icon={<Icon.ArrowRight size={13} />}
                onClick={() => navigate(`/dashboard/quiz/${quiz.id}`)}
              >
                Pokreni
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
