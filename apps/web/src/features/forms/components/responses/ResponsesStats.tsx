// Summary stats bar above the responses table.
import { useTranslation } from "react-i18next";
import { FormResponse } from "../../models/FormResponse";

interface ResponsesStatsProps {
  responses: FormResponse[];
  questionsCount: number;
}

export function ResponsesStats({ responses, questionsCount }: ResponsesStatsProps) {
  const { t, i18n } = useTranslation("forms");
  const lastResponseDate = responses.length
    ? new Date(Math.max(...responses.map(r => new Date(r.submittedAt).getTime())))
        .toLocaleDateString(i18n.language, { day: "2-digit", month: "2-digit", year: "numeric" })
    : "-";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <div className="card text-center py-4">
        <p className="text-2xl font-bold text-primary-700">{responses.length}</p>
        <p className="text-xs text-gray-400 mt-0.5">{t("stats.total")}</p>
      </div>
      <div className="card text-center py-4">
        <p className="text-2xl font-bold text-primary-700">{questionsCount}</p>
        <p className="text-xs text-gray-400 mt-0.5">{t("stats.questions")}</p>
      </div>
      <div className="card text-center py-4">
        <p className="text-sm font-semibold text-primary-700">{lastResponseDate}</p>
        <p className="text-xs text-gray-400 mt-0.5">{t("stats.lastResponse")}</p>
      </div>
    </div>
  );
}
