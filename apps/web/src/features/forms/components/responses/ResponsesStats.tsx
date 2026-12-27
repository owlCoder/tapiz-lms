// The numbers above the list of responses.
import { useTranslation } from "react-i18next";
import { StatTiles } from "../../../../shared/components/ui/StatTiles";
import { dateLocale } from "../../../../utils/date";
import type { FormResponse } from "../../models/FormResponse";

interface ResponsesStatsProps {
  responses: FormResponse[];
  questionsCount: number;
}

export function ResponsesStats({ responses, questionsCount }: ResponsesStatsProps) {
  const { t } = useTranslation("forms");
  const last = responses.length
    ? new Date(Math.max(...responses.map((r) => new Date(r.submittedAt).getTime())))
        .toLocaleDateString(dateLocale(), { day: "numeric", month: "short" })
    : "-";

  return (
    <StatTiles
      items={[
        { label: t("stats.total"), value: responses.length },
        { label: t("stats.questions"), value: questionsCount },
        { label: t("stats.lastResponse"), value: last },
      ]}
    />
  );
}
