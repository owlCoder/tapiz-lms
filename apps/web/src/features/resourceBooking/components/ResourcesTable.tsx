import { useTranslation } from "react-i18next";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { ActionMenu, Badge, DataTable, type Column } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ResourcesTableProps {
  resources: ResourceDto[];
  isLoading: boolean;
  onEdit: (resource: ResourceDto) => void;
  onDelete: (resource: ResourceDto) => void;
}

export function ResourcesTable({ resources, isLoading, onEdit, onDelete }: ResourcesTableProps) {
  const { t } = useTranslation("resourceBooking");

  const columns: Column<ResourceDto>[] = [
    {
      id: "name",
      header: t("table.name"),
      cell: (resource) => (
        <span className="text-[13px] font-semibold text-txt-1">{resource.name}</span>
      ),
    },
    {
      id: "equipmentType",
      header: t("table.equipmentType"),
      cell: (resource) => (
        <span className="text-[11px] font-semibold text-txt-4">{resource.equipmentType || "-"}</span>
      ),
    },
    {
      id: "capacity",
      header: t("table.capacity"),
      cell: (resource) => (
        <span className="text-[11px] font-semibold text-txt-4">{resource.capacity ?? "-"}</span>
      ),
    },
    {
      id: "status",
      header: t("table.status"),
      cell: (resource) => (
        <Badge variant={resource.isActive ? "success" : "muted"}>
          {resource.isActive ? t("table.active") : t("table.inactive")}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable<ResourceDto>
      data={resources}
      columns={columns}
      rowKey={(resource) => String(resource.id)}
      isLoading={isLoading}
      loadingRows={4}
      emptyState={t("table.empty")}
      rowActions={(resource) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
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
      )}
      mobileCard={(resource) => (
        <div className="border-t border-border px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-txt-1">{resource.name}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-txt-4">
                {resource.equipmentType || "-"}{resource.capacity != null ? ` · ${resource.capacity}` : ""}
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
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
        </div>
      )}
    />
  );
}
