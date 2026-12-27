import { useState } from "react";
import { Folder, Search, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import { timeAgo } from "../../../../utils/date";
import { matchesQuery } from "../../../../utils/search";
import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
import { materialStatus } from "../utils/materialStatus";

interface MaterialListProps {
  folders: string[];
  grouped: Map<string, MaterialSummaryDto[]>;
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Every material of the subject, under the folder it is in. */
export function MaterialList({ folders, grouped, selectedId, onSelect }: MaterialListProps) {
  const { t } = useNamespace("subjects");
  const [search, setSearch] = useState("");
  const query = search.trim();
  const shown = folders
    .map((folder) => ({ folder, materials: (grouped.get(folder) ?? []).filter((material) => !query || matchesQuery(query, material.title, material.description, folder)) }))
    .filter((group) => group.materials.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-(--tapiz-card-border) p-2.5">
        <ListSearchInput className="w-full" value={search} onChange={setSearch} placeholder={t("materials.search")} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {shown.length === 0 && (
          <p className="flex items-center justify-center gap-2 py-8 text-sm text-txt-4"><Search size={15} aria-hidden />{t("materials.noMatches")}</p>
        )}
        {shown.map(({ folder, materials }) => (
          <section key={folder} className="mb-2">
            <h2 className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-txt-3">
              <Folder size={13} aria-hidden />
              <span className="truncate">{folder || t("materialsPage.noFolder")}</span>
              <span className="tabular-nums text-txt-4">{materials.length}</span>
            </h2>
            <ul className="space-y-0.5">
              {materials.map((material) => {
                const selected = material.id === selectedId;
                const status = materialStatus(material);
                return (
                  <li key={material.id}>
                    <button
                      type="button"
                      aria-current={selected || undefined}
                      onClick={() => onSelect(material.id)}
                      className={`flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg py-2 pl-4 pr-2.5 text-left ${selected ? "tapiz-list-selected" : "text-txt-1 hover:bg-(--tapiz-hover)"}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{material.title}</span>
                        <span className={`block truncate text-xs ${selected ? "opacity-75" : "text-txt-4"}`}>
                          {t("materials.fileCount", { count: material.attachments.length })} · {timeAgo(material.createdAt)}
                        </span>
                      </span>
                      {status !== "visible" && (
                        <span className={`shrink-0 ${selected ? "rounded-full bg-(--tapiz-card-bg)" : ""}`}>
                          <StatusBadge variant={status === "scheduled" ? "warning" : "inactive"} label={t(status === "scheduled" ? "materials.scheduled" : "materials.expired")} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
