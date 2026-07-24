import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { ActionMenu, Badge, SkeletonCard } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import {
  COMPACT_CARD_CLASSNAME,
  COMPACT_CARD_EDGE_GLYPH_CLASSNAME,
  COMPACT_CARD_GRID_CLASSNAME,
} from "../../../shared/components/ui/listRowStyles";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";

interface ResourcesTableProps {
  resources: ResourceDto[];
  isLoading: boolean;
  onEdit: (resource: ResourceDto) => void;
  onDelete: (resource: ResourceDto) => void;
}

/** Card list, matching RoomsTable - see the note there on why not a table. */
export function ResourcesTable({ resources, isLoading, onEdit, onDelete }: ResourcesTableProps) {
  const { t } = useTranslation("resourceBooking");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return resources;
    return resources.filter((resource) =>
      [resource.name, resource.equipmentType].some((f) => f?.toLowerCase().includes(needle)),
    );
  }, [resources, query]);

  return (
    <div className="space-y-4">
      <ListSearchInput
        value={query}
        onChange={setQuery}
        placeholder={t("table.searchEquipment")}
        className="max-w-sm"
      />

      {isLoading ? (
        <div className={COMPACT_CARD_GRID_CLASSNAME}>
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <TableEmptyState
          icon={<Icon.Monitor size={28} className="text-txt-3" />}
          message={query.trim() ? t("table.noMatches") : t("table.empty")}
        />
      ) : (
        <div className={COMPACT_CARD_GRID_CLASSNAME}>
          {filtered.map((resource) => (
            <article
              key={resource.id}
              className={`${COMPACT_CARD_CLASSNAME} ${resource.isActive ? "" : "opacity-60"}`}
            >
              <Icon.Monitor aria-hidden="true" className={COMPACT_CARD_EDGE_GLYPH_CLASSNAME} />

              <div className="relative flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-300/15 bg-primary-300/8 text-primary-300">
                  <Icon.Monitor size={15} />
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-txt-1">{resource.name}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {resource.equipmentType && <Badge>{resource.equipmentType}</Badge>}
                    {resource.capacity != null && (
                      <Badge variant="muted">{t("table.capacity")}: {resource.capacity}</Badge>
                    )}
                    {!resource.isActive && <Badge variant="muted">{t("table.inactive")}</Badge>}
                  </div>
                </div>

                <div className="shrink-0">
                  <ActionMenu
                    label={t("table.actions")}
                    icon={<Icon.Gear size={12} />}
                    buttonVariant="secondary"
                    buttonSize="xs"
                    menuStyle={{ minWidth: "12rem" }}
                    items={[
                      { key: "edit", label: t("table.edit"), icon: <Icon.Edit size={14} />, onSelect: () => onEdit(resource) },
                      { key: "delete", label: t("table.delete"), icon: <Icon.Trash size={14} />, danger: true, onSelect: () => onDelete(resource) },
                    ]}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
