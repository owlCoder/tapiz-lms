interface AttemptQuestionNavProps {
  questions: { id: number }[];
  currentQ: number;
  answers: Map<number, number[]>;
  onSelect: (index: number) => void;
}

export function AttemptQuestionNav({ questions, currentQ, answers, onSelect }: AttemptQuestionNavProps) {
  return (
    <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto border-b border-b-border-hi bg-ink-300 px-6 py-2">
      {questions.map((question, index) => {
        const answered = (answers.get(question.id) ?? []).length > 0;
        const current = index === currentQ;

        return (
          <button
            key={question.id}
            onClick={() => onSelect(index)}
            className={`h-8 w-8 shrink-0 border text-xs font-mono font-bold ${
              current
                ? "border-primary-300 bg-primary-300 text-black"
                : answered
                  ? "border-primary-300 bg-[rgba(94,231,255,0.15)] text-primary-300"
                  : "border-border-hi bg-ink-400 text-txt-3"
            }`}
          >
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}
