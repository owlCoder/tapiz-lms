import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminService } from "@tapizlabs/sdk/resources/admin/adminService";
import { useLanguage } from "../../../../shared/hooks/useLanguage";
import type { Langs } from "../types";
import {
  IncidentActions,
  IncidentDeleteDialogs,
  IncidentMetaEditor,
  IncidentRowHeader,
  IncidentTitleEditor,
  IncidentUpdatesEditor,
  type DeleteTarget,
  type IncidentMetaChange,
  type IncidentRowProps,
} from "./incident-row";

export function IncidentRow({ incident }: IncidentRowProps) {
  const { language } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [titleTranslations, setTitleTranslations] = useState<Langs>(incident.translations ?? {});
  const [updateTranslations, setUpdateTranslations] = useState<Record<number, Langs>>(
    Object.fromEntries(incident.updates.map((update) => [update.id, update.translations ?? {}]))
  );
  const [newMsg, setNewMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [editTitle, setEditTitle] = useState(incident.title);
  const [editMessages, setEditMessages] = useState<Record<number, string>>(
    Object.fromEntries(incident.updates.map((update) => [update.id, update.message]))
  );

  const invalidateIncidents = () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] });

  const saveIncidentTitle = useMutation({
    mutationFn: () => adminService.updateIncident(incident.id, { title: editTitle.trim() }),
    onSuccess: invalidateIncidents,
  });

  const saveIncidentTranslations = useMutation({
    mutationFn: () => adminService.updateIncident(incident.id, { translations: titleTranslations }),
    onSuccess: invalidateIncidents,
  });

  const saveUpdateMessage = useMutation({
    mutationFn: (updateId: number) => adminService.updateIncidentUpdate(updateId, { message: editMessages[updateId]?.trim() }),
    onSuccess: invalidateIncidents,
  });

  const saveUpdateTranslations = useMutation({
    mutationFn: (updateId: number) => adminService.updateIncidentUpdate(updateId, { translations: updateTranslations[updateId] }),
    onSuccess: invalidateIncidents,
  });

  const resolveIncident = useMutation({
    mutationFn: () =>
      adminService.updateIncident(incident.id, {
        status: "resolved",
        resolvedAt: new Date().toISOString(),
      }),
    onSuccess: invalidateIncidents,
  });

  const addUpdate = useMutation({
    mutationFn: () => adminService.createIncidentUpdate(incident.id, newMsg.trim()),
    onSuccess: () => {
      invalidateIncidents();
      setNewMsg("");
    },
  });

  const deleteIncident = useMutation({
    mutationFn: () => adminService.deleteIncident(incident.id),
    onSuccess: invalidateIncidents,
  });

  const deleteUpdate = useMutation({
    mutationFn: (id: number) => adminService.deleteIncidentUpdate(id),
    onSuccess: invalidateIncidents,
  });

  const updateMeta = useMutation({
    mutationFn: (data: IncidentMetaChange) => adminService.updateIncident(incident.id, data),
    onSuccess: invalidateIncidents,
  });

  return (
    <>
      <IncidentRowHeader incident={incident} language={language} open={open} onToggle={() => setOpen((isOpen) => !isOpen)} />

      <div
        className={`grid bg-ink-200 transition-[grid-template-rows] duration-300 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 py-4 flex flex-col gap-5">
            <IncidentMetaEditor
              severity={incident.severity}
              status={incident.status}
              onChange={(data) => updateMeta.mutate(data)}
            />

            <IncidentTitleEditor
              title={editTitle}
              originalTitle={incident.title}
              translations={titleTranslations}
              savingTitle={saveIncidentTitle.isPending}
              savingTranslations={saveIncidentTranslations.isPending}
              onTitleChange={setEditTitle}
              onTranslationsChange={setTitleTranslations}
              onSaveTitle={() => saveIncidentTitle.mutate()}
              onSaveTranslations={() => saveIncidentTranslations.mutate()}
            />

            <IncidentUpdatesEditor
              incident={incident}
              editMessages={editMessages}
              updateTranslations={updateTranslations}
              newMessage={newMsg}
              savingMessage={saveUpdateMessage.isPending}
              savingTranslations={saveUpdateTranslations.isPending}
              addingUpdate={addUpdate.isPending}
              onEditMessage={(updateId, value) => setEditMessages((prev) => ({ ...prev, [updateId]: value }))}
              onSaveMessage={(updateId) => saveUpdateMessage.mutate(updateId)}
              onChangeTranslations={(updateId, value) => setUpdateTranslations((prev) => ({ ...prev, [updateId]: value }))}
              onSaveTranslations={(updateId) => saveUpdateTranslations.mutate(updateId)}
              onDeleteUpdate={(updateId) => setDeleteTarget({ kind: "update", id: updateId })}
              onNewMessageChange={setNewMsg}
              onAddUpdate={() => addUpdate.mutate()}
            />

            <IncidentActions
              status={incident.status}
              resolving={resolveIncident.isPending}
              onResolve={() => resolveIncident.mutate()}
              onDelete={() => setDeleteTarget({ kind: "incident" })}
            />
          </div>
        </div>
      </div>

      <IncidentDeleteDialogs
        incident={incident}
        deleteTarget={deleteTarget}
        deletingIncident={deleteIncident.isPending}
        deletingUpdate={deleteUpdate.isPending}
        onConfirmIncident={() => deleteIncident.mutate()}
        onConfirmUpdate={(updateId) => deleteUpdate.mutate(updateId)}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
