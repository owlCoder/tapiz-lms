import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
export { timeAgo } from "../../../../utils/date";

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

