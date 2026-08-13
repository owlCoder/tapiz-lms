import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
export { groupByFolder, sortFolders } from "../utils/materialGrouping";
export { timeAgo } from "../../../../utils/date";

export function getFolderSuggestions(materials: MaterialSummaryDto[]) {
  return [...new Set(materials.map((material) => material.folder).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "sr"),
  );
}
