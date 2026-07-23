import { useTranslation } from "react-i18next";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ResourcePickerProps {
  resources: ResourceDto[];
  isLoading: boolean;
  selectedId: number | null;
  onSelect: (resource: ResourceDto) => void;
}

const TYPE_ICON: Record<ResourceDto["type"], typeof Icon.Monitor> = {
  room: Icon.Faculty,
  equipment: Icon.Monitor,
  lab: Icon.Cpu,
};

export function ResourcePicker({ resources, isLoading, selectedId, onSelect }: ResourcePickerProps) {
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

  if (resources.length === 0) {
    return (
      <Surface padding="md" className="text-center text-sm text-txt-3">
        {t("table.empty")}
      </Surface>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {resources.map((resource) => {
        const TypeIcon = TYPE_ICON[resource.type] ?? Icon.Monitor;
        const active = resource.id === selectedId;
        return (
          <button
            key={resource.id}
            type="button"
            onClick={() => onSelect(resource)}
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
              <span className="block truncate text-sm font-semibold text-txt-1">{resource.name}</span>
              <span className="block truncate text-xs text-txt-4">{t(`type.${resource.type}`)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
