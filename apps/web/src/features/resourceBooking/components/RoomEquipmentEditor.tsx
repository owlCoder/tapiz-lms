import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { RoomDto } from "@tapizlabs/sdk/resource-booking";
import { useAddRoomEquipment, useRemoveRoomEquipment, useRoomEquipment } from "../hooks/useResourceBooking";
import { Button, EmptyState, SidePanel, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";
import { DeleteResourceDialog } from "./DeleteResourceDialog";

interface RoomEquipmentEditorProps {
  room: RoomDto | null;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Manages a room's fixed equipment inventory — descriptive info only (e.g. "room 215 has: a
 * projector, an AC remote"), NOT itself bookable and NOT linked to the standalone `resources`
 * equipment catalog.
 */
export function RoomEquipmentEditor({ room, isOpen, onClose }: RoomEquipmentEditorProps) {
  const { t } = useTranslation("resourceBooking");
  const roomId = room?.id ?? 0;

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");

  const { data: items = [], isLoading } = useRoomEquipment(roomId);
  const { mutate: addItem, isPending: adding } = useAddRoomEquipment();
  const { mutate: removeItem, isPending: removing } = useRemoveRoomEquipment();
  // Deleting inventory is destructive and unrecoverable, so it confirms first like every other
  // destructive action in this feature.
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  const handleAdd = () => {
    if (!name.trim() || !room) return;
    addItem(
      { roomId: room.id, data: { name: name.trim(), quantity: Number(quantity) || 1, note } },
      { onSuccess: () => { setName(""); setQuantity("1"); setNote(""); } },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("room.equipmentEditorTitle")}
      subtitle={room?.name ?? ""}
      icon={<Icon.Server size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
          <Field label={t("room.equipmentNameLabel")}>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={iS} maxLength={200} />
          </Field>
          <Field label={t("room.equipmentQuantityLabel")}>
            <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} min={1} max={10000} className={iS} />
          </Field>
        </div>
        <Field label={t("room.equipmentNoteLabel")}>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className={iS} maxLength={500} placeholder={t("room.equipmentNotePlaceholder")} />
        </Field>
        <Button type="button" icon={<Icon.Plus size={14} />} loading={adding} onClick={handleAdd} disabled={!name.trim()}>
          {t("room.addEquipment")}
        </Button>

        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        )}

        {!isLoading && items.length === 0 && (
          <EmptyState icon={<Icon.Server size={20} />} message={t("room.equipmentEmpty")} />
        )}

        {!isLoading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-ink-300/25 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-txt-1">
                    {item.name}{item.quantity > 1 ? ` ×${item.quantity}` : ""}
                  </p>
                  {item.note && <p className="truncate text-xs text-txt-4">{item.note}</p>}
                </div>
                <Button
                  type="button"
                  variant="outline-danger"
                  size="xs"
                  icon={<Icon.Trash size={13} />}
                  onClick={() => setDeleteTarget(item)}
                >
                  {t("table.delete")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DeleteResourceDialog
        target={deleteTarget}
        loading={removing}
        onConfirm={() => {
          if (!deleteTarget) return;
          removeItem({ roomId, equipmentId: deleteTarget.id }, { onSettled: () => setDeleteTarget(null) });
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </SidePanel>
  );
}
