import { dateLocale } from "../../../../utils/date";
export const PAGE_SIZE = 3;

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "upravo";
  if (min < 60) return `pre ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `pre ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `pre ${days} d`;
  return new Date(iso).toLocaleDateString(dateLocale());
}
