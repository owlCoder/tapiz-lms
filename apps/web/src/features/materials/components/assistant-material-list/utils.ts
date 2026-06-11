import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
import { dateLocale } from "../../../../utils/date";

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

export function getFolderSuggestions(materials: MaterialSummaryDto[]) {
  return [...new Set(materials.map((material) => material.folder).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "sr"),
  );
}

export function groupByFolder(materials: MaterialSummaryDto[]) {
  const grouped = new Map<string, MaterialSummaryDto[]>();

  for (const material of materials) {
    const key = material.folder ?? "";
    const list = grouped.get(key) ?? [];
    list.push(material);
    grouped.set(key, list);
  }

  return grouped;
}

export function sortFolders(folders: string[]) {
  return [...folders].sort((a, b) => {
    if (a === "" && b !== "") return 1;
    if (b === "" && a !== "") return -1;
    return a.localeCompare(b, "sr");
  });
}

