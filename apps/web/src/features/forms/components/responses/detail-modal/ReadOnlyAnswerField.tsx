import * as Icon from "@tapizlabs/ui";
import type { Question } from "./types";
import { isUrl } from "./utils";

interface ReadOnlyAnswerFieldProps {
  question: Question;
  answer: string | string[] | undefined;
  noAnswerLabel: string;
}

export function ReadOnlyAnswerField({ question, answer, noAnswerLabel }: ReadOnlyAnswerFieldProps) {
  const display = Array.isArray(answer) ? answer.filter(Boolean) : answer ? [answer] : [];

  return (
    <div className="rounded-xl border border-border/50 bg-ink-100/42 p-3.5">
      <p className="mb-1.5 text-xs font-semibold text-txt-4">{question.label}</p>
      {display.length === 0 ? (
        <p className="text-sm italic text-txt-4">{noAnswerLabel}</p>
      ) : display.length === 1 ? (
        isUrl(String(display[0])) ? (
          <a
            href={String(display[0])}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 break-all rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2.5 text-sm text-txt-1"
          >
            <span>{display[0]}</span>
            <Icon.ExternalLink size={12} className="shrink-0" />
          </a>
        ) : (
          <p className="whitespace-pre-wrap rounded-xl border border-border/45 bg-ink-200/55 px-3 py-2.5 text-sm text-txt-1">
            {display[0]}
          </p>
        )
      ) : (
        <ul className="space-y-1">
          {display.map((item, index) => (
            <li key={index} className="flex items-center gap-2 text-sm text-txt-1">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-400" />
              {isUrl(String(item)) ? (
                <a
                  href={String(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 break-all text-primary-400"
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
