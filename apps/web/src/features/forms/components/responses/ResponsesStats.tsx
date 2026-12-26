// Summary stats bar above the responses table.
import { useTranslation } from "react-i18next";
import { FormResponse } from "../../models/FormResponse";
import { dateLocale } from "../../../../utils/date";

interface ResponsesStatsProps {
  responses: FormResponse[];
  questionsCount: number;
}

export function ResponsesStats({ responses, questionsCount }: ResponsesStatsProps) {
  const { t } = useTranslation("forms");
  const lastResponseDate = responses.length
    ? new Date(Math.max(...responses.map(r => new Date(r.submittedAt).getTime())))
        .toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric" })
    : "-";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-border/55 bg-ink-100/48 px-4 py-4 text-center">
        <p className="font-display text-2xl font-bold text-primary-300">{responses.length}</p>
        <p className="mt-1 text-xs font-medium text-txt-3">{t("stats.total")}</p>
      </div>
      <div className="rounded-2xl border border-border/55 bg-ink-100/48 px-4 py-4 text-center">
        <p className="font-display text-2xl font-bold text-primary-300">{questionsCount}</p>
        <p className="mt-1 text-xs font-medium text-txt-3">{t("stats.questions")}</p>
      </div>
      <div className="rounded-2xl border border-border/55 bg-ink-100/48 px-4 py-4 text-center">
        <p className="font-display text-sm font-bold text-primary-300">{lastResponseDate}</p>
        <p className="mt-1 text-xs font-medium text-txt-3">{t("stats.lastResponse")}</p>
      </div>
    </div>
  );
}
