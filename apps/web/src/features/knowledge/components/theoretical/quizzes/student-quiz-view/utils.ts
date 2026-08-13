import { dateLocale } from "../../../../../../utils/date";
export function formatScorePercent(score: number, maxScore: number) {
  if (!maxScore) return "-";
  return `${Math.round((score / maxScore) * 100)}%`;
}

export function formatQuizDate(value: string | Date | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
