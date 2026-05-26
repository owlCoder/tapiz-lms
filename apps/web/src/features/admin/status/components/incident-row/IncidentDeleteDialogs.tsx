import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../../../../../shared/components/ui/modals/ConfirmDialog";
import type { IncidentDeleteDialogsProps } from "./types";

export function IncidentDeleteDialogs({
  incident,
  deleteTarget,
  deletingIncident,
  deletingUpdate,
  onConfirmIncident,
  onConfirmUpdate,
  onCancel,
}: IncidentDeleteDialogsProps) {
  const { t } = useTranslation("admin");

  if (deleteTarget?.kind === "incident") {
    return (
      <ConfirmDialog
        title={t("status.deleteIncidentTitle")}
        description={<>{t("status.deleteIncidentDesc", { title: incident.title })}</>}
        confirmLabel={t("status.delete")}
        loading={deletingIncident}
        onConfirm={onConfirmIncident}
        onCancel={onCancel}
      />
    );
  }

  if (deleteTarget?.kind === "update") {
    return (
      <ConfirmDialog
        title={t("status.deleteUpdateTitle")}
        description={t("status.deleteUpdateDesc")}
        confirmLabel={t("status.delete")}
        loading={deletingUpdate}
        onConfirm={() => onConfirmUpdate(deleteTarget.id)}
        onCancel={onCancel}
      />
    );
  }

  return null;
}
