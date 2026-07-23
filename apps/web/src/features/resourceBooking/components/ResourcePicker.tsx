import { useTranslation } from "react-i18next";
import type { ResourceDto, RoomDto } from "@tapizlabs/sdk/resource-booking";
import { Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

/** Either a room or a standalone equipment resource — the two are now distinct bookable concepts. */
export type BookingTarget =
  | { kind: "room"; room: RoomDto }
  | { kind: "resource"; resource: ResourceDto };

interface ResourcePickerProps {
  rooms: RoomDto[];
  resources: ResourceDto[];
  isLoading: boolean;
  selected: BookingTarget | null;
  onSelect: (target: BookingTarget) => void;
}

const ROOM_TYPE_ICON: Record<RoomDto["roomType"], typeof Icon.Monitor> = {
  classroom: Icon.Faculty,
  lecture_hall: Icon.Faculty,
  lab: Icon.Cpu,
  office: Icon.Faculty,
  defense_hall: Icon.Faculty,
};

function targetId(target: BookingTarget): string {
  return target.kind === "room" ? `room-${target.room.id}` : `resource-${target.resource.id}`;
}

export function ResourcePicker({ rooms, resources, isLoading, selected, onSelect }: ResourcePickerProps) {
  const { t } = useTranslation("resourceBooking");

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }

  if (rooms.length === 0 && resources.length === 0) {
    return (
      <Surface padding="md" className="text-center text-sm text-txt-3">
        {t("table.empty")}
      </Surface>
    );
  }

  const selectedId = selected ? targetId(selected) : null;

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {rooms.map((room) => {
        const TypeIcon = ROOM_TYPE_ICON[room.roomType] ?? Icon.Faculty;
        const active = targetId({ kind: "room", room }) === selectedId;
        return (
          <button
            key={`room-${room.id}`}
            type="button"
            onClick={() => onSelect({ kind: "room", room })}
            className={`flex min-h-16 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
              active
                ? "border-primary-300/50 bg-primary-300/8"
                : "border-border/50 bg-ink-300/25 hover:border-border hover:bg-ink-300/40"
            }`}
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
              <TypeIcon size={16} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-txt-1">{room.name}</span>
              <span className="block truncate text-xs text-txt-4">{t(`roomType.${room.roomType}`)}</span>
            </span>
          </button>
        );
      })}
      {resources.map((resource) => {
        const active = targetId({ kind: "resource", resource }) === selectedId;
        return (
          <button
            key={`resource-${resource.id}`}
            type="button"
            onClick={() => onSelect({ kind: "resource", resource })}
            className={`flex min-h-16 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
              active
                ? "border-primary-300/50 bg-primary-300/8"
                : "border-border/50 bg-ink-300/25 hover:border-border hover:bg-ink-300/40"
            }`}
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
              <Icon.Monitor size={16} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-txt-1">{resource.name}</span>
              <span className="block truncate text-xs text-txt-4">{resource.equipmentType || t("type.equipment")}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
