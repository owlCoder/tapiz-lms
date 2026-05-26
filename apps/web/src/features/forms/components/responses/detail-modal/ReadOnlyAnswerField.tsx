import * as Icon from "../../../../../shared/components/icons";
import type { Question } from "./types";
import { isUrl } from "./utils";

interface ReadOnlyAnswerFieldProps {
  question: Question;
  answer: string | string[] | undefined;
}

export function ReadOnlyAnswerField({ question, answer }: ReadOnlyAnswerFieldProps) {
  const display = Array.isArray(answer) ? answer.filter(Boolean) : answer ? [answer] : [];

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-txt-4)]">{question.label}</p>
      {display.length === 0 ? (
        <p className="text-sm italic text-[var(--color-txt-4)]">Bez odgovora</p>
      ) : display.length === 1 ? (
        isUrl(String(display[0])) ? (
          <a
            href={String(display[0])}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 break-all border-l-2 border-l-[var(--color-primary-600)] bg-[var(--color-ink-300)] px-3 py-2.5 text-sm text-[var(--color-primary-400)]"
          >
            <span>{display[0]}</span>
            <Icon.ExternalLink size={12} className="shrink-0" />
          </a>
        ) : (
          <p className="whitespace-pre-wrap border-l-2 border-l-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2.5 text-sm text-[var(--color-txt-1)]">
            {display[0]}
          </p>
        )
      ) : (
        <ul className="space-y-1">
          {display.map((item, index) => (
            <li key={index} className="flex items-center gap-2 text-sm text-[var(--color-txt-1)]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary-400)]" />
              {isUrl(String(item)) ? (
                <a
                  href={String(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 break-all text-[var(--color-primary-400)]"
                >
                  <span>{item}</span>
                  <Icon.ExternalLink size={11} className="shrink-0" />
                </a>
              ) : (
                item
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
