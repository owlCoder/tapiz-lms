import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { adminService } from "../../services/adminService";
import { useLanguage } from "../../../../shared/hooks/useLanguage";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Check, ChevronDown, Plus, Trash } from "../../../../shared/components/icons";
import { adminInputClass as iS } from "../../components/adminFormStyles";
import { SEV_COLOR, STA_COLOR } from "../constants";
import type { Incident, Langs, Severity, Status } from "../types";
import { localizedText } from "../utils";
import { StatusBadge } from "./StatusBadge";
import { TranslationFields } from "./TranslationFields";
import { UpdateRow } from "./UpdateRow";

interface IncidentRowProps {
  incident: Incident;
}

export function IncidentRow({ incident }: IncidentRowProps) {
  const { t } = useTranslation("admin");
  const { language } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [titleTranslations, setTitleTranslations] = useState<Langs>(incident.translations ?? {});
  const [updateTranslations, setUpdateTranslations] = useState<Record<number, Langs>>(
    Object.fromEntries(incident.updates.map((u) => [u.id, u.translations ?? {}]))
  );
  const [newMsg, setNewMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "incident" } | { kind: "update"; id: number } | null>(null);
  const [editTitle, setEditTitle] = useState(incident.title);
  const [editMessages, setEditMessages] = useState<Record<number, string>>(
    Object.fromEntries(incident.updates.map((u) => [u.id, u.message]))
  );

  const saveIncidentTitle = useMutation({
    mutationFn: () => adminService.updateIncident(incident.id, { title: editTitle.trim() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const saveIncidentTranslations = useMutation({
    mutationFn: () => adminService.updateIncident(incident.id, { translations: titleTranslations }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const saveUpdateMessage = useMutation({
    mutationFn: (updateId: number) => adminService.updateIncidentUpdate(updateId, { message: editMessages[updateId]?.trim() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const saveUpdateTranslations = useMutation({
    mutationFn: (updateId: number) => adminService.updateIncidentUpdate(updateId, { translations: updateTranslations[updateId] }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const resolveIncident = useMutation({
    mutationFn: () =>
      adminService.updateIncident(incident.id, {
        status: "resolved",
        resolvedAt: new Date().toISOString(),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const addUpdate = useMutation({
    mutationFn: () => adminService.createIncidentUpdate(incident.id, newMsg.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "incidents"] });
      setNewMsg("");
    },
  });

  const deleteIncident = useMutation({
    mutationFn: () => adminService.deleteIncident(incident.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const deleteUpdate = useMutation({
    mutationFn: (id: number) => adminService.deleteIncidentUpdate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const updateMeta = useMutation({
    mutationFn: (data: { severity?: Severity; status?: Status }) => adminService.updateIncident(incident.id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  return (
    <>
      <div
        className={`flex items-center justify-between px-4 py-3 gap-3 flex-wrap cursor-pointer select-none bg-ink-300 ${
          open ? "border-b border-border" : "border-b border-transparent"
        }`}
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SEV_COLOR[incident.severity] }} />
          <div className="min-w-0">
            <span className="font-semibold text-sm block truncate text-txt-1">
              {localizedText(incident.title, incident.translations, language)}
            </span>
            <span className="font-mono text-[10px] text-txt-4">
              {incident.displayId}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge label={incident.severity} color={SEV_COLOR[incident.severity]} />
          <StatusBadge label={incident.status} color={STA_COLOR[incident.status]} />
          <ChevronDown
            size={14}
            className={`text-txt-4 transition-transform duration-300 ease-out ${open ? "rotate-180" : "rotate-0"}`}
          />
        </div>
      </div>

      <div
        className={`grid bg-ink-200 transition-[grid-template-rows] duration-300 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 py-4 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5 text-txt-4">
                  {t("status.severity")}
                </div>
                <select className={iS} value={incident.severity} onChange={(e) => updateMeta.mutate({ severity: e.target.value as Severity })}>
                  <option value="minor">Minor</option>
                  <option value="major">Major</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5 text-txt-4">
                  {t("status.statusLabel")}
                </div>
                <select className={iS} value={incident.status} onChange={(e) => updateMeta.mutate({ status: e.target.value as Status })}>
                  <option value="investigating">Investigating</option>
                  <option value="identified">Identified</option>
                  <option value="monitoring">Monitoring</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            <div>
              <div className="font-mono text-[9px] tracking-widest uppercase mb-1 text-txt-4">
                {t("status.titleField")}
              </div>
              <div className="flex gap-2 mb-2">
                <input className={`${iS} flex-1`} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                <Button
                  variant="primary"
                  size="xs"
                  icon={<Check size={12} />}
                  onClick={() => saveIncidentTitle.mutate()}
                  loading={saveIncidentTitle.isPending}
                  disabled={!editTitle.trim() || editTitle.trim() === incident.title}
                >
                  {t("status.save")}
                </Button>
              </div>
              <div className="font-mono text-[9px] tracking-widest uppercase mb-1 text-txt-4">
                {t("status.titleTranslations")}
              </div>
              <TranslationFields original={editTitle || incident.title} value={titleTranslations} onChange={setTitleTranslations} />
              <div className="flex justify-end mt-2">
                <Button
                  variant="primary"
                  size="xs"
                  icon={<Check size={12} />}
                  onClick={() => saveIncidentTranslations.mutate()}
                  loading={saveIncidentTranslations.isPending}
                >
                  {t("status.saveTitleTranslations")}
                </Button>
              </div>
            </div>

            <div>
              <div className="font-mono text-[9px] tracking-widest uppercase mb-2 text-txt-4">
                {t("status.updates")}
              </div>
              {incident.updates.length === 0 && (
                <div className="font-mono text-xs py-2 text-txt-4">
                  {t("status.noUpdates")}
                </div>
              )}
              <div className="relative">
                {incident.updates.length > 0 && <div className="absolute left-2 top-2 bottom-2 w-px bg-border" />}
                {incident.updates.map((upd) => (
                  <UpdateRow
                    key={upd.id}
                    upd={upd}
                    editMessage={editMessages[upd.id] ?? upd.message}
                    onEditMessage={(v) => setEditMessages((prev) => ({ ...prev, [upd.id]: v }))}
                    onSaveMessage={() => saveUpdateMessage.mutate(upd.id)}
                    savingMessage={saveUpdateMessage.isPending}
                    translations={updateTranslations[upd.id] ?? {}}
                    onChangeTranslations={(v) => setUpdateTranslations((prev) => ({ ...prev, [upd.id]: v }))}
                    onSaveTranslations={() => saveUpdateTranslations.mutate(upd.id)}
                    savingTranslations={saveUpdateTranslations.isPending}
                    onDelete={() => setDeleteTarget({ kind: "update", id: upd.id })}
                    saveLabel={t("status.save")}
                    saveTranslationLabel={t("status.saveMessageTranslation")}
                  />
                ))}
              </div>

              <div className="flex gap-2 mt-1">
                <input
                  className={`${iS} flex-1`}
                  value={newMsg}
                  placeholder={t("status.newUpdatePlaceholder")}
                  onChange={(e) => setNewMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newMsg.trim()) {
                      addUpdate.mutate();
                    }
                  }}
                />
                <Button
                  variant="secondary"
                  size="xs"
                  icon={<Plus size={12} />}
                  onClick={() => addUpdate.mutate()}
                  loading={addUpdate.isPending}
                  disabled={!newMsg.trim()}
                >
                  {t("status.add")}
                </Button>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {incident.status !== "resolved" && (
                <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={() => resolveIncident.mutate()} loading={resolveIncident.isPending}>
                  {t("status.markResolved")}
                </Button>
              )}
              <Button variant="danger" size="xs" icon={<Trash size={12} />} onClick={() => setDeleteTarget({ kind: "incident" })}>
                {t("status.deleteIncident")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {deleteTarget?.kind === "incident" && (
        <ConfirmDialog
          title={t("status.deleteIncidentTitle")}
          description={<>{t("status.deleteIncidentDesc", { title: incident.title })}</>}
          confirmLabel={t("status.delete")}
          loading={deleteIncident.isPending}
          onConfirm={() => deleteIncident.mutate()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      {deleteTarget?.kind === "update" && (
        <ConfirmDialog
          title={t("status.deleteUpdateTitle")}
          description={t("status.deleteUpdateDesc")}
          confirmLabel={t("status.delete")}
          loading={deleteUpdate.isPending}
          onConfirm={() => deleteUpdate.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
