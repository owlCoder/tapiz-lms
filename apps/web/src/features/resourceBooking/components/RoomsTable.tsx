import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RoomDto } from "@tapizlabs/sdk/resource-booking";
import { ActionMenu, Badge, SkeletonCard } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import {
  COMPACT_CARD_CLASSNAME,
  COMPACT_CARD_EDGE_GLYPH_CLASSNAME,
  COMPACT_CARD_GRID_CLASSNAME,
} from "../../../shared/components/ui/listRowStyles";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";

interface RoomsTableProps {
  rooms: RoomDto[];
  isLoading: boolean;
  onEdit: (room: RoomDto) => void;
  onManageEquipment: (room: RoomDto) => void;
  onDelete: (room: RoomDto) => void;
}

/**
 * Card list: a room has a handful of short attributes, so cards read better
 * than a mostly-empty 4-column table (matches the bookings screen).
 */
export function RoomsTable({ rooms, isLoading, onEdit, onManageEquipment, onDelete }: RoomsTableProps) {
  const { t } = useTranslation("resourceBooking");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rooms;
    return rooms.filter((room) =>
      [room.name, t(`roomType.${room.roomType}`)].some((f) => f?.toLowerCase().includes(needle)),
    );
  }, [rooms, query, t]);

  const rowActionItems = (room: RoomDto) => [
    { key: "equipment", label: t("room.manageEquipment"), icon: <Icon.Server size={14} />, onSelect: () => onManageEquipment(room) },
    { key: "edit", label: t("table.edit"), icon: <Icon.Edit size={14} />, onSelect: () => onEdit(room) },
    { key: "delete", label: t("table.delete"), icon: <Icon.Trash size={14} />, danger: true, onSelect: () => onDelete(room) },
  ];

  return (
    <div className="space-y-4">
      <ListSearchInput
        value={query}
        onChange={setQuery}
        placeholder={t("table.searchRooms")}
        className="max-w-sm"
      />

      {isLoading ? (
        <div className={COMPACT_CARD_GRID_CLASSNAME}>
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <TableEmptyState
          icon={<Icon.Faculty size={28} className="text-txt-3" />}
          message={query.trim() ? t("table.noMatches") : t("table.empty")}
        />
      ) : (
        <div className={COMPACT_CARD_GRID_CLASSNAME}>
          {filtered.map((room) => (
            <article
              key={room.id}
              className={`${COMPACT_CARD_CLASSNAME} ${room.isActive ? "" : "opacity-60"}`}
            >
              <Icon.Faculty aria-hidden="true" className={COMPACT_CARD_EDGE_GLYPH_CLASSNAME} />

              <div className="relative flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-300/15 bg-primary-300/8 text-primary-300">
                  <Icon.Faculty size={15} />
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-txt-1">{room.name}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge>{t(`roomType.${room.roomType}`)}</Badge>
                    {room.capacity != null && (
                      <Badge variant="muted">{t("table.capacity")}: {room.capacity}</Badge>
                    )}
                    {!room.isActive && <Badge variant="muted">{t("table.inactive")}</Badge>}
                  </div>
                </div>

                <div className="shrink-0">
                  <ActionMenu
                    label={t("table.actions")}
                    icon={<Icon.Gear size={12} />}
                    buttonVariant="secondary"
                    buttonSize="xs"
                    menuStyle={{ minWidth: "12rem" }}
                    items={rowActionItems(room)}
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
