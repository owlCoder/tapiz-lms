import { dateLocale } from "../../../../utils/date";
export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);

  if (min < 1) return "upravo";
  if (min < 60) return `pre ${min} min`;

  const h = Math.floor(min / 60);
  if (h < 24) return `pre ${h} h`;

  const d = Math.floor(h / 24);
  if (d < 7) return `pre ${d} d`;

  return new Date(iso).toLocaleDateString(dateLocale());
}

