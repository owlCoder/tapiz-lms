import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { latinToCyrillic } from "../../../utils/latinToCyrillic";
import type { ResourceDto, RoomDto } from "@tapizlabs/sdk/resource-booking";
import { Button, EmptyState, SearchInput, SegmentedTabs, Select, Surface } from "@tapizlabs/ui";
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

const PAGE_SIZE = 24;
type TargetFilter = "all" | "room" | "resource";
type RoomTypeFilter = "all" | RoomDto["roomType"];
type CapacityFilter = 0 | 30 | 60 | 100 | 200;

function matchesQuery(values: Array<string | number | null>, query: string): boolean {
  if (!query) return true;
  const cyrillicQuery = latinToCyrillic(query);
  const haystack = values.join(" ").toLocaleLowerCase();
  const searchable = `${haystack} ${latinToCyrillic(haystack)}`;
  return searchable.includes(query) || searchable.includes(cyrillicQuery);
}

export function ResourcePicker({ rooms, resources, isLoading, selected, onSelect }: ResourcePickerProps) {
  const { t } = useTranslation("resourceBooking");
  const [query, setQuery] = useState("");
  const [targetFilter, setTargetFilter] = useState<TargetFilter>("all");
  const [roomType, setRoomType] = useState<RoomTypeFilter>("all");
  const [minimumCapacity, setMinimumCapacity] = useState<CapacityFilter>(0);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const collator = useMemo(() => new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }), []);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredRooms = useMemo(() => {
    if (targetFilter === "resource") return [];
    return rooms
      .filter((room) => roomType === "all" || room.roomType === roomType)
      .filter((room) => minimumCapacity === 0 || (room.capacity ?? 0) >= minimumCapacity)
      .filter((room) => matchesQuery([room.name, room.description, room.capacity, t(`roomType.${room.roomType}`)], normalizedQuery))
      .sort((a, b) => collator.compare(a.name, b.name));
  }, [collator, minimumCapacity, normalizedQuery, roomType, rooms, t, targetFilter]);
  const filteredResources = useMemo(() => {
    if (targetFilter === "room" || roomType !== "all" || minimumCapacity > 0) return [];
    return resources
      .filter((resource) => matchesQuery([resource.name, resource.description, resource.equipmentType, resource.capacity], normalizedQuery))
      .sort((a, b) => collator.compare(a.name, b.name));
  }, [collator, minimumCapacity, normalizedQuery, resources, roomType, targetFilter]);

  const totalMatches = filteredRooms.length + filteredResources.length;
  const visibleRooms = filteredRooms.slice(0, visibleLimit);
  const visibleResources = filteredResources.slice(0, Math.max(0, visibleLimit - visibleRooms.length));
  const hasFilters = query.length > 0 || targetFilter !== "all" || roomType !== "all" || minimumCapacity > 0;
  const updateFilter = (update: () => void) => {
    update();
    setVisibleLimit(PAGE_SIZE);
  };
  const clearFilters = () => {
    setQuery("");
    setTargetFilter("all");
    setRoomType("all");
    setMinimumCapacity(0);
    setVisibleLimit(PAGE_SIZE);
  };

  if (isLoading) {
    return <PageLoadingState />;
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
    <Surface padding="none" className="overflow-hidden">
      <div className="space-y-5 border-b border-border/60 p-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-txt-3">{t("picker.searchLabel")}</p>
          <SearchInput
            value={query}
            onChange={(value) => updateFilter(() => setQuery(value))}
            placeholder={t("picker.searchPlaceholder")}
            wrapperClassName="w-full"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <p className="text-xs font-semibold text-txt-3">{t("picker.resourceKindLabel")}</p>
            <SegmentedTabs
              activeId={targetFilter}
              onChange={(id) => updateFilter(() => setTargetFilter(id as TargetFilter))}
              size="md"
              className="w-full flex-nowrap"
              buttonClassName="min-w-0 flex-1 justify-center"
              items={[
                { id: "all", label: t("picker.all"), icon: <Icon.Grid size={14} /> },
                { id: "room", label: t("inventoryPage.tabRooms"), icon: <Icon.Faculty size={14} /> },
                { id: "resource", label: t("inventoryPage.tabEquipment"), icon: <Icon.Monitor size={14} /> },
              ]}
            />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-txt-3">{t("picker.roomTypeLabel")}</p>
            <Select
              value={roomType}
              onChange={(event) => updateFilter(() => setRoomType(event.target.value as RoomTypeFilter))}
              className="w-full"
              disabled={targetFilter === "resource"}
            >
              <option value="all">{t("picker.allRoomTypes")}</option>
              {(Object.keys(ROOM_TYPE_ICON) as RoomDto["roomType"][]).map((type) => (
                <option key={type} value={type}>{t(`roomType.${type}`)}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-txt-3">{t("picker.capacityLabel")}</p>
            <Select
              value={minimumCapacity}
              onChange={(event) => updateFilter(() => {
                const capacity = Number(event.target.value) as CapacityFilter;
                setMinimumCapacity(capacity);
                if (capacity > 0) setTargetFilter("room");
              })}
              className="w-full"
              disabled={targetFilter === "resource"}
            >
              <option value={0}>{t("picker.anyCapacity")}</option>
              {[30, 60, 100, 200].map((capacity) => (
                <option key={capacity} value={capacity}>{t("picker.minimumCapacity", { count: capacity })}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="-mx-5 -mb-5 flex min-h-12 flex-wrap items-center justify-between gap-3 border-t border-border/50 bg-ink-300/20 px-5 py-2.5">
          <p className="text-xs-plus text-txt-3">
            {t("picker.results", { shown: Math.min(visibleLimit, totalMatches), total: totalMatches })}
          </p>
          {hasFilters ? (
            <Button variant="ghost" size="xs" icon={<Icon.X size={12} />} onClick={clearFilters}>
              {t("picker.clear")}
            </Button>
          ) : null}
        </div>
      </div>

      {totalMatches === 0 ? (
        <div className="min-h-72">
          <EmptyState glyph="search" icon={<Icon.Search size={22} />} title={t("picker.noResultsTitle")} description={t("picker.noResultsDescription")} />
        </div>
      ) : null}

      {totalMatches > 0 ? (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-primary-300/10 text-primary-300"><Icon.Grid size={15} /></span>
              <div>
                <p className="text-sm font-semibold text-txt-1">{t("picker.catalogTitle")}</p>
                <p className="text-xs text-txt-4">{t("picker.catalogSubtitle")}</p>
              </div>
            </div>
            <span className="rounded-full bg-ink-300 px-2 py-1 text-xs font-semibold text-txt-3">
              {Math.min(visibleLimit, totalMatches)} / {totalMatches}
            </span>
          </div>
          <div className="max-h-[40rem] space-y-5 overflow-y-auto overscroll-contain p-4">
      {visibleRooms.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs-plus font-semibold text-txt-2">{t("inventoryPage.tabRooms")}</span>
            <span className="text-xs text-txt-4">{filteredRooms.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {visibleRooms.map((room) => {
              const TypeIcon = ROOM_TYPE_ICON[room.roomType] ?? Icon.Faculty;
              const active = targetId({ kind: "room", room }) === selectedId;
              return (
                <button
                  key={`room-${room.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect({ kind: "room", room })}
                  className={`group relative isolate flex min-h-18 items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/40 ${
                    active
                      ? "border-primary-300/55 bg-primary-300/10 shadow-sm"
                      : "border-border/60 bg-ink-200 hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-sm"
                  }`}
                >
                  <TypeIcon aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-3 h-16 w-16 rotate-12 text-primary-300 opacity-[0.06]" />
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
                    <TypeIcon size={16} />
                  </span>
                  <span className="relative min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-txt-1">{room.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-txt-4">
                      <span>{t(`roomType.${room.roomType}`)}</span>
                      {room.capacity ? <><span aria-hidden>·</span><Icon.Users size={11} /><span>{room.capacity}</span></> : null}
                    </span>
                  </span>
                  {active ? <Icon.Check size={15} className="relative shrink-0 text-primary-300" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {visibleResources.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs-plus font-semibold text-txt-2">{t("inventoryPage.tabEquipment")}</span>
            <span className="text-xs text-txt-4">{filteredResources.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {visibleResources.map((resource) => {
              const TypeIcon = resourceIcon(resource);
              const active = targetId({ kind: "resource", resource }) === selectedId;
              return (
                <button
                  key={`resource-${resource.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect({ kind: "resource", resource })}
                  className={`group relative isolate flex min-h-18 items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/40 ${
                    active
                      ? "border-primary-300/55 bg-primary-300/10 shadow-sm"
                      : "border-border/60 bg-ink-200 hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-sm"
                  }`}
                >
                  <TypeIcon aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-3 h-16 w-16 rotate-12 text-primary-300 opacity-[0.06]" />
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary-300/15 text-primary-300" : "bg-ink-300/60 text-txt-3"}`}>
                    <TypeIcon size={16} />
                  </span>
                  <span className="relative min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-txt-1">{resource.name}</span>
                    <span className="block truncate text-xs text-txt-4">{resource.equipmentType || t("type.equipment")}</span>
                  </span>
                  {active ? <Icon.Check size={15} className="relative shrink-0 text-primary-300" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {visibleLimit < totalMatches ? (
        <div className="flex justify-center border-t border-border/50 pt-4">
          <Button variant="secondary" size="sm" icon={<Icon.ChevronDown size={14} />} onClick={() => setVisibleLimit((current) => current + PAGE_SIZE)}>
            {t("picker.showMore", { count: Math.min(PAGE_SIZE, totalMatches - visibleLimit) })}
          </Button>
        </div>
      ) : null}
          </div>
        </>
      ) : null}
    </Surface>
  );
}
