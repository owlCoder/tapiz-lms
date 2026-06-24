interface AttemptQuestionNavProps {
  questions: { id: number }[];
  currentQ: number;
  answers: Map<number, number[]>;
  onSelect: (index: number) => void;
}

export function AttemptQuestionNav({ questions, currentQ, answers, onSelect }: AttemptQuestionNavProps) {
  return (
    <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto border-b border-b-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-6 py-2">
      {questions.map((question, index) => {
        const answered = (answers.get(question.id) ?? []).length > 0;
        const current = index === currentQ;

        return (
          <button
            key={question.id}
            onClick={() => onSelect(index)}
            className={`h-8 w-8 shrink-0 border text-xs font-mono font-bold ${
              current
                ? "border-[var(--color-primary-300)] bg-[var(--color-primary-300)] text-black"
                : answered
                  ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.15)] text-[var(--color-primary-300)]"
                  : "border-[var(--color-border-hi)] bg-[var(--color-ink-400)] text-[var(--color-txt-3)]"
            }`}
          >
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}
