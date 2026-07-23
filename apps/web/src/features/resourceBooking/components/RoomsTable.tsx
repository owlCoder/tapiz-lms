import { useTranslation } from "react-i18next";
import type { RoomDto } from "@tapizlabs/sdk/resource-booking";
import { ActionMenu, Badge, DataTable, type Column } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface RoomsTableProps {
  rooms: RoomDto[];
  isLoading: boolean;
  onEdit: (room: RoomDto) => void;
  onManageEquipment: (room: RoomDto) => void;
  onDelete: (room: RoomDto) => void;
}

export function RoomsTable({ rooms, isLoading, onEdit, onManageEquipment, onDelete }: RoomsTableProps) {
  const { t } = useTranslation("resourceBooking");

  const columns: Column<RoomDto>[] = [
    {
      id: "name",
      header: t("table.name"),
      cell: (room) => (
        <span className="text-[13px] font-semibold text-txt-1">{room.name}</span>
      ),
    },
    {
      id: "roomType",
      header: t("table.type"),
      cell: (room) => (
        <span className="text-[11px] font-semibold text-txt-4">{t(`roomType.${room.roomType}`)}</span>
      ),
    },
    {
      id: "capacity",
      header: t("table.capacity"),
      cell: (room) => (
        <span className="text-[11px] font-semibold text-txt-4">{room.capacity ?? "-"}</span>
      ),
    },
    {
      id: "status",
      header: t("table.status"),
      cell: (room) => (
        <Badge variant={room.isActive ? "success" : "muted"}>
          {room.isActive ? t("table.active") : t("table.inactive")}
        </Badge>
      ),
    },
  ];

  const rowActionItems = (room: RoomDto) => [
    { key: "equipment", label: t("room.manageEquipment"), icon: <Icon.Server size={14} />, onSelect: () => onManageEquipment(room) },
    { key: "edit", label: t("table.edit"), icon: <Icon.Edit size={14} />, onSelect: () => onEdit(room) },
    { key: "delete", label: t("table.delete"), icon: <Icon.Trash size={14} />, danger: true, onSelect: () => onDelete(room) },
  ];

  return (
    <DataTable<RoomDto>
      data={rooms}
      columns={columns}
      rowKey={(room) => String(room.id)}
      isLoading={isLoading}
      loadingRows={4}
      emptyState={t("table.empty")}
      rowActions={(room) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <ActionMenu
            label={t("table.actions")}
            icon={<Icon.Gear size={12} />}
            buttonVariant="secondary"
            buttonSize="xs"
            menuStyle={{ minWidth: "12rem" }}
            items={rowActionItems(room)}
          />
        </div>
      )}
      mobileCard={(room) => (
        <div className="border-t border-border px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{room.name}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-txt-4">
                {t(`roomType.${room.roomType}`)}{room.capacity != null ? ` · ${room.capacity}` : ""}
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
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
        </div>
      )}
    />
  );
}
