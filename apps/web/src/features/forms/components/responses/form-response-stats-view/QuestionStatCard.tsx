import { useTranslation } from "react-i18next";
import { BarOption } from "./BarOption";
import { TextAnswers } from "./TextAnswers";
import type { QuestionStatCardProps } from "./types";

export function QuestionStatCard({ stat }: QuestionStatCardProps) {
  const { t } = useTranslation("forms");
  const hasOptions = stat.options && stat.options.length > 0 && stat.totalResponses > 0;

  return (
    <section className="flex flex-col gap-3 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4">
      <header className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-sm font-semibold wrap-break-word text-txt-1">{stat.text}</h3>
        <span className="shrink-0 text-xs text-txt-3">{t("card.responses", { count: stat.totalResponses })}</span>
      </header>
      {hasOptions && stat.options?.map((option, index) => <BarOption key={`${option.text}-${index}`} {...option} />)}
      {stat.answers && stat.answers.length > 0 && <TextAnswers answers={stat.answers} />}
    </section>
  );
}
