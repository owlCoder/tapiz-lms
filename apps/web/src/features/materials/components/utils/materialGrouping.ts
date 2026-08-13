import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";

export function groupByFolder(materials: MaterialSummaryDto[]): Map<string, MaterialSummaryDto[]> {
  const grouped = new Map<string, MaterialSummaryDto[]>();
  for (const material of materials) {
    const key = material.folder ?? "";
    const list = grouped.get(key) ?? [];
    list.push(material);
    grouped.set(key, list);
  }
  return grouped;
}

export function sortFolders(folders: string[]): string[] {
  return [...folders].sort((a, b) => {
    if (a === "" && b !== "") return 1;
    if (b === "" && a !== "") return -1;
    return a.localeCompare(b, "sr");
  });
}
