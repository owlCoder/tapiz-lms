interface AttemptQuestionNavProps {
  questions: { id: number }[];
  currentQ: number;
  answers: Map<number, number[]>;
  onSelect: (index: number) => void;
}

export function AttemptQuestionNav({ questions, currentQ, answers, onSelect }: AttemptQuestionNavProps) {
  return (
    <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto border-b border-border/60 bg-ink-300 px-6 py-2">
      {questions.map((question, index) => {
        const answered = (answers.get(question.id) ?? []).length > 0;
        const current = index === currentQ;

        return (
          <button
            key={question.id}
            onClick={() => onSelect(index)}
            className={`h-8 w-8 shrink-0 rounded-lg border text-xs font-bold transition-colors duration-150 ${
              current
                ? "border-(--tapiz-selected) bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
                : answered
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
                  : "border-border/60 bg-ink-400 text-txt-3"
            }`}
          >
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}
