import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ChevronDown, ChevronUp } from "@tapizlabs/ui";
import type { TextAnswersProps } from "./types";

export function TextAnswers({ answers }: TextAnswersProps) {
  const { t } = useTranslation("forms");
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? answers : answers.slice(0, 5);

  return (
    <div className="flex flex-col">
      <ul>
        {shown.map((answer, index) => (
          <li key={`${answer}-${index}`} className="border-t border-border py-1.5 text-sm wrap-break-word text-txt-1">{answer}</li>
        ))}
      </ul>
      {answers.length > 5 && (
        <Button type="button" variant="ghost" size="sm" className="self-start" icon={expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />} onClick={() => setExpanded((open) => !open)}>
          {expanded ? t("statsView.showLess") : t("statsView.showMore", { count: answers.length - 5 })}
        </Button>
      )}
    </div>
  );
}
