import { ExternalLink } from "@tapizlabs/ui";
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
    <div className="border-t border-border pt-3 first:border-t-0 first:pt-0">
      <p className="text-xs font-semibold text-txt-3">{question.label}</p>
      {display.length === 0 ? (
        <p className="text-sm text-txt-3">{noAnswerLabel}</p>
      ) : (
        display.map((item, index) =>
          isUrl(String(item)) ? (
            <a key={index} href={String(item)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 break-all text-sm text-txt-1 underline">
              <span>{item}</span>
              <ExternalLink size={12} className="shrink-0" />
            </a>
          ) : (
            <p key={index} className="text-sm whitespace-pre-wrap wrap-break-word text-txt-1">{item}</p>
          ),
        )
      )}
    </div>
  );
}
