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
  lecture_hall: Icon.Presentation,
  lab: Icon.FlaskConical,
  office: Icon.Briefcase,
  defense_hall: Icon.Gavel,
};

const EQUIPMENT_TYPE_ICON_PATTERNS: [RegExp, typeof Icon.Monitor][] = [
  [/camera/i, Icon.Camera],
  [/vr|oculus|virtual/i, Icon.Glasses],
  [/projector/i, Icon.Projector],
  [/speaker|ozvučenj|zvuk|audio/i, Icon.Speaker],
  [/laptop/i, Icon.Laptop],
  [/video|snimanj/i, Icon.Video],
];

function resourceIcon(resource: ResourceDto): typeof Icon.Monitor {
  const haystack = `${resource.equipmentType} ${resource.name}`;
  for (const [pattern, IconComponent] of EQUIPMENT_TYPE_ICON_PATTERNS) {
    if (pattern.test(haystack)) return IconComponent;
  }
  return Icon.Monitor;
}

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
    <div className="space-y-4">
      {rooms.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-semibold text-txt-3">{t("inventoryPage.tabRooms")}</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {rooms.map((room) => {
              const TypeIcon = ROOM_TYPE_ICON[room.roomType] ?? Icon.Faculty;
              const active = targetId({ kind: "room", room }) === selectedId;
              return (
                <button
                  key={`room-${room.id}`}
                  type="button"
                  onClick={() => onSelect({ kind: "room", room })}
                  className={`group relative isolate flex min-h-16 items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-primary-300/50 bg-primary-300/8"
                      : "border-border/60 bg-ink-200 hover:border-border-hi/80"
                  }`}
                >
                  <TypeIcon aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-3 h-16 w-16 rotate-12 text-primary-300 opacity-[0.06]" />
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
                    <TypeIcon size={16} />
                  </span>
                  <span className="relative min-w-0">
                    <span className="block truncate text-sm font-semibold text-txt-1">{room.name}</span>
                    <span className="block truncate text-xs text-txt-4">{t(`roomType.${room.roomType}`)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {resources.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-semibold text-txt-3">{t("inventoryPage.tabEquipment")}</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {resources.map((resource) => {
              const TypeIcon = resourceIcon(resource);
              const active = targetId({ kind: "resource", resource }) === selectedId;
              return (
                <button
                  key={`resource-${resource.id}`}
                  type="button"
                  onClick={() => onSelect({ kind: "resource", resource })}
                  className={`group relative isolate flex min-h-16 items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-primary-300/50 bg-primary-300/8"
                      : "border-border/60 bg-ink-200 hover:border-border-hi/80"
                  }`}
                >
                  <TypeIcon aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-3 h-16 w-16 rotate-12 text-primary-300 opacity-[0.06]" />
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
                    <TypeIcon size={16} />
                  </span>
                  <span className="relative min-w-0">
                    <span className="block truncate text-sm font-semibold text-txt-1">{resource.name}</span>
                    <span className="block truncate text-xs text-txt-4">{resource.equipmentType || t("type.equipment")}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
