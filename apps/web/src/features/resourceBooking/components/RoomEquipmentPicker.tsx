import { useTranslation } from "react-i18next";
import type { ResourceDto, RoomEquipmentDto } from "@tapizlabs/sdk/resource-booking";
import { Checkbox } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface RoomEquipmentPickerProps {
  /** The room's fixed inventory (read-only, descriptive). */
  fixedEquipment: RoomEquipmentDto[];
  /** Standalone-bookable equipment catalog, offered as optional extras on top of the room. */
  bookableResources: ResourceDto[];
  selectedResourceIds: number[];
  onToggle: (resourceId: number) => void;
}

/** Shown when a room is selected in the booking form: its fixed inventory plus an optional multi-select for extra portable equipment. */
export function RoomEquipmentPicker({ fixedEquipment, bookableResources, selectedResourceIds, onToggle }: RoomEquipmentPickerProps) {
  const { t } = useTranslation("resourceBooking");

  return (
    <div className="space-y-3">
      {fixedEquipment.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-txt-4">{t("room.fixedEquipmentLabel")}</p>
          <ul className="flex flex-wrap gap-1.5">
            {fixedEquipment.map((item) => (
              <li key={item.id} className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-ink-300/25 px-2.5 py-1 text-xs text-txt-3">
                <Icon.Check size={12} className="text-txt-4" />
                {item.name}
                {item.quantity > 1 ? ` ×${item.quantity}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {bookableResources.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-txt-4">{t("room.extraEquipmentLabel")}</p>
          <div className="space-y-1.5">
            {bookableResources.map((resource) => (
              <Checkbox
                key={resource.id}
                checked={selectedResourceIds.includes(resource.id)}
                onChange={() => onToggle(resource.id)}
                label={resource.name}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
