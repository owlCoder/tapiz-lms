import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, InfoBanner, Plus, SegmentedTabs } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../shared/hooks/useToast";
import {
  ResourceForm,
  ResourcesTable,
  RoomForm,
  RoomsTable,
  RoomEquipmentEditor,
  PendingApprovalsPanel,
  DeleteResourceDialog,
  useResources,
  useDeleteResource,
  useRooms,
  useDeleteRoom,
} from "../../features/resourceBooking";
import type { ResourceDto, RoomDto } from "@tapizlabs/sdk/resource-booking";

type Tab = "rooms" | "equipment" | "approvals";

export default function FMResourcesPage() {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>("rooms");

  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [editRoomTarget, setEditRoomTarget] = useState<RoomDto | null>(null);
  const [equipmentRoomTarget, setEquipmentRoomTarget] = useState<RoomDto | null>(null);
  const [deleteRoomTarget, setDeleteRoomTarget] = useState<RoomDto | null>(null);

  const [showCreateResource, setShowCreateResource] = useState(false);
  const [editResourceTarget, setEditResourceTarget] = useState<ResourceDto | null>(null);
  const [deleteResourceTarget, setDeleteResourceTarget] = useState<ResourceDto | null>(null);

  const { data: rooms = [], isLoading: loadingRooms } = useRooms();
  const { mutate: deleteRoom, isPending: deletingRoom } = useDeleteRoom();

  const { data: resources = [], isLoading: loadingResources } = useResources();
  const { mutate: deleteResource, isPending: deletingResource } = useDeleteResource();

  const handleDeleteRoomConfirm = () => {
    if (!deleteRoomTarget) return;
    deleteRoom(deleteRoomTarget.id, {
      onSuccess: () => { showToast(t("toasts.roomDeleted"), true); setDeleteRoomTarget(null); },
      onError: () => { showToast(t("toasts.deleteError"), false); setDeleteRoomTarget(null); },
    });
  };

  const handleDeleteResourceConfirm = () => {
    if (!deleteResourceTarget) return;
    deleteResource(deleteResourceTarget.id, {
      onSuccess: () => { showToast(t("toasts.equipmentDeleted"), true); setDeleteResourceTarget(null); },
      onError: () => { showToast(t("toasts.deleteError"), false); setDeleteResourceTarget(null); },
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("inventoryPage.title")}
        subtitle={t("inventoryPage.subtitle")}
        icon={<Icon.Server size={20} />}
        action={
          tab === "rooms" ? (
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreateRoom(true)}>
              {t("room.newRoom")}
            </Button>
          ) : tab === "equipment" ? (
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreateResource(true)}>
              {t("inventoryPage.newResource")}
            </Button>
          ) : undefined
        }
        aside={<InfoBanner text={t("inventoryPage.info")} />}
      />

      <SegmentedTabs
        items={[
          { id: "rooms", label: t("inventoryPage.tabRooms"), icon: <Icon.Faculty size={14} /> },
          { id: "equipment", label: t("inventoryPage.tabEquipment"), icon: <Icon.Monitor size={14} /> },
          { id: "approvals", label: t("approval.title"), icon: <Icon.ClipboardCheck size={14} /> },
        ]}
        activeId={tab}
        onChange={(id) => setTab(id as Tab)}
      />

      {tab === "rooms" && (
        <RoomsTable
          rooms={rooms}
          isLoading={loadingRooms}
          onEdit={setEditRoomTarget}
          onManageEquipment={setEquipmentRoomTarget}
          onDelete={setDeleteRoomTarget}
        />
      )}

      {tab === "equipment" && (
        <ResourcesTable
          resources={resources}
          isLoading={loadingResources}
          onEdit={setEditResourceTarget}
          onDelete={setDeleteResourceTarget}
        />
      )}

      {tab === "approvals" && <PendingApprovalsPanel />}

      <RoomForm
        room={null}
        isOpen={showCreateRoom}
        onDone={(ok) => { setShowCreateRoom(false); if (ok) showToast(t("toasts.roomSaved"), true); }}
      />
      <RoomForm
        room={editRoomTarget}
        isOpen={editRoomTarget != null}
        onDone={(ok) => { setEditRoomTarget(null); if (ok) showToast(t("toasts.roomSaved"), true); }}
      />
      <RoomEquipmentEditor
        room={equipmentRoomTarget}
        isOpen={equipmentRoomTarget != null}
        onClose={() => setEquipmentRoomTarget(null)}
      />
      <DeleteResourceDialog
        target={deleteRoomTarget}
        loading={deletingRoom}
        onConfirm={handleDeleteRoomConfirm}
        onCancel={() => setDeleteRoomTarget(null)}
      />

      <ResourceForm
        resource={null}
        isOpen={showCreateResource}
        onDone={(ok) => { setShowCreateResource(false); if (ok) showToast(t("toasts.equipmentSaved"), true); }}
      />
      <ResourceForm
        resource={editResourceTarget}
        isOpen={editResourceTarget != null}
        onDone={(ok) => { setEditResourceTarget(null); if (ok) showToast(t("toasts.equipmentSaved"), true); }}
      />
      <DeleteResourceDialog
        target={deleteResourceTarget}
        loading={deletingResource}
        onConfirm={handleDeleteResourceConfirm}
        onCancel={() => setDeleteResourceTarget(null)}
      />
    </div>
  );
}
