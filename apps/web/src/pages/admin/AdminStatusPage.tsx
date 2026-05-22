import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Plus, Trash, Check, X, ChevronDown, Zap, Info } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { adminInputClass as iS, adminLabelClass as lS } from "../../features/admin/components/adminFormStyles";
import { Field } from "../../features/admin/components/Field";
import { useLanguage } from "../../shared/hooks/useLanguage";

/* ─── Types ──────────────────────────────────────────────────────────────── */
type Severity = "minor" | "major" | "critical";
type Status   = "investigating" | "identified" | "monitoring" | "resolved";
type Langs    = { en?: string; fr?: string; hu?: string; "sr-Cyrl"?: string };

interface Update { id: number; message: string; translations: Langs; createdAt: string; }
interface Incident {
  id: number; displayId: string; title: string; translations: Langs;
  severity: Severity; status: Status; createdAt: string; resolvedAt: string | null;
  updates: Update[];
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */
const LANG_LABELS: Record<keyof Langs, string> = {
  en: "English",
  fr: "Français",
  hu: "Magyar",
  "sr-Cyrl": "Српски (ћирилица)",
};
const LANGS = Object.keys(LANG_LABELS) as (keyof Langs)[];

function localizedText(original: string, translations: Langs, lang: string): string {
  return translations[lang as keyof Langs] || original;
}

const SEV_COLOR: Record<Severity, string> = { minor: "#BA7517", major: "#D4537E", critical: "#D4537E" };
const STA_COLOR: Record<Status, string>   = { investigating: "#BA7517", identified: "#BA7517", monitoring: "#378ADD", resolved: "#1D9E75" };

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest"
      style={{ color, background: `${color}18`, border: `1px solid ${color}40` }}>
      {label.toUpperCase()}
    </span>
  );
}

/* ─── Translation inputs — tabbed by language ────────────────────────────── */
function TranslationFields({ original, value, onChange }: {
  original: string;
  value: Langs;
  onChange: (v: Langs) => void;
}) {
  const [activeTab, setActiveTab] = useState<keyof Langs>("en");

  return (
    <div className="mt-3" style={{ border: "1px solid var(--color-border)" }}>
      {/* original label */}
      <div className="px-3 pt-2.5 pb-1.5 font-mono text-[9px] tracking-widest uppercase"
        style={{ color: "var(--color-txt-4)", background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
        Original (sr): <span style={{ color: "var(--color-txt-3)" }}>{original}</span>
      </div>

      {/* tab bar */}
      <div className="flex" style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
        {LANGS.map(lang => (
          <button
            key={lang}
            onClick={e => { e.stopPropagation(); setActiveTab(lang); }}
            className="px-3 py-1.5 font-mono text-[10px] tracking-wider transition-colors"
            style={{
              color: activeTab === lang ? "var(--color-txt-1)" : "var(--color-txt-4)",
              borderBottom: activeTab === lang ? "2px solid var(--color-primary)" : "2px solid transparent",
              background: activeTab === lang ? "var(--color-ink-200)" : "transparent",
            }}
          >
            {lang === "sr-Cyrl" ? "СР" : lang.toUpperCase()}
            {value[lang] ? (
              <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full align-middle" style={{ background: "var(--color-primary)" }} />
            ) : null}
          </button>
        ))}
      </div>

      {/* active tab input */}
      <div className="p-3" style={{ background: "var(--color-ink-200)" }}>
        <label className={lS}>{LANG_LABELS[activeTab]}</label>
        <input
          className={iS}
          placeholder={`${LANG_LABELS[activeTab]} prevod…`}
          value={value[activeTab] ?? ""}
          onChange={e => onChange({ ...value, [activeTab]: e.target.value })}
        />
      </div>
    </div>
  );
}

/* ─── New incident form ──────────────────────────────────────────────────── */
function NewIncidentForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [form, setForm] = useState({ title: "", severity: "minor" as Severity, firstMessage: "" });

  const create = useMutation({
    mutationFn: () => adminService.createIncident({
      title:    form.title.trim(),
      severity: form.severity,
      updates:  form.firstMessage.trim() ? [{ message: form.firstMessage.trim() }] : [],
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "incidents"] }); onClose(); },
  });

  return (
    <div className="p-4 mb-6" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
      <div className="font-mono text-[9px] tracking-widest uppercase mb-3" style={{ color: "var(--color-txt-4)" }}>
        {t("status.newIncident")}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <Field label={t("status.titleField")}>
          <input className={iS} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder={t("status.titlePlaceholder")} />
        </Field>
        <Field label={t("status.severity")}>
          <select className={iS} value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as Severity }))}>
            <option value="minor">Minor</option>
            <option value="major">Major</option>
            <option value="critical">Critical</option>
          </select>
        </Field>
      </div>
      <Field label={t("status.firstMessage")}>
        <input className={iS} value={form.firstMessage} onChange={e => setForm(f => ({ ...f, firstMessage: e.target.value }))}
          placeholder={t("status.firstMessagePlaceholder")} />
      </Field>
      <div className="flex gap-2 justify-end mt-3">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onClose}>{t("status.cancel")}</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />}
          onClick={() => create.mutate()} loading={create.isPending} disabled={!form.title.trim()}>
          {t("status.create")}
        </Button>
      </div>
    </div>
  );
}

/* ─── Single update entry on the timeline ───────────────────────────────── */
function UpdateRow({ upd, editMessage, onEditMessage, onSaveMessage, savingMessage,
  translations, onChangeTranslations, onSaveTranslations, savingTranslations,
  onDelete, saveLabel, saveTranslationLabel }: {
  upd: Update;
  editMessage: string;
  onEditMessage: (v: string) => void;
  onSaveMessage: () => void;
  savingMessage: boolean;
  translations: Langs;
  onChangeTranslations: (v: Langs) => void;
  onSaveTranslations: () => void;
  savingTranslations: boolean;
  onDelete: () => void;
  saveLabel: string;
  saveTranslationLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const time = new Date(upd.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = new Date(upd.createdAt).toLocaleDateString([], { day: "2-digit", month: "short" });

  return (
    <div className="relative pl-6 mb-3">
      {/* dot */}
      <span className="absolute left-0 top-1.75 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center"
        style={{ background: "var(--color-ink-200)", borderColor: "var(--color-border)", zIndex: 1 }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--color-primary)" }} />
      </span>

      {/* compact header row */}
      <div className="flex items-start gap-2 group">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[9px] leading-tight mb-0.5"
            style={{ color: "var(--color-txt-3)" }}>
            <span>{time}</span>
            <span style={{ color: "var(--color-txt-4)" }}>·</span>
            <span>{date}</span>
          </div>
          <p className="text-[12px] leading-snug cursor-pointer select-none"
            style={{ color: "var(--color-txt-1)" }}
            onClick={() => setExpanded(o => !o)}>
            {editMessage}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button className="rounded-full p-0.5 transition-colors"
            title="Detalji i prevodi"
            style={{ color: expanded ? "var(--color-primary)" : "var(--color-txt-2)" }}
            onClick={() => setExpanded(o => !o)}>
            <Info size={13} />
          </button>
          <button className="text-red-400 hover:text-red-300 transition-colors"
            onClick={onDelete}>
            <Trash size={12} />
          </button>
        </div>
      </div>

      {/* expandable edit area */}
      <div style={{
        display: "grid",
        gridTemplateRows: expanded ? "1fr" : "0fr",
        transition: "grid-template-rows 300ms cubic-bezier(0.4,0,0.2,1)",
      }}>
        <div style={{ overflow: "hidden" }}>
          <div className="mt-2 flex flex-col gap-2">
            {/* existing translations — read only */}
            {Object.entries(LANG_LABELS).some(([k]) => translations[k as keyof Langs]) && (
              <div className="p-2.5" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                <div className="font-mono text-[9px] tracking-widest uppercase mb-2" style={{ color: "var(--color-txt-4)" }}>Prevodi</div>
                <div className="flex flex-col gap-1.5">
                  {(Object.entries(LANG_LABELS) as [keyof Langs, string][]).map(([k, label]) =>
                    translations[k] ? (
                      <div key={k} className="flex gap-2 items-start">
                        <span className="font-mono text-[9px] tracking-widest uppercase shrink-0 pt-0.5 w-8" style={{ color: "var(--color-txt-4)" }}>{k === "sr-Cyrl" ? "СР" : k.toUpperCase()}</span>
                        <span className="text-[11px] leading-snug" style={{ color: "var(--color-txt-2)" }}>{translations[k]}</span>
                      </div>
                    ) : null
                  )}
                </div>
              </div>
            )}
            {/* edit form */}
            <div className="p-3 flex flex-col gap-2" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
              <div className="flex items-start gap-2">
                <textarea className={`${iS} flex-1 resize-none text-[11px]`} rows={2}
                  value={editMessage}
                  onChange={e => onEditMessage(e.target.value)} />
                <Button variant="primary" size="xs" icon={<Check size={12} />}
                  onClick={onSaveMessage}
                  loading={savingMessage}
                  disabled={!editMessage.trim() || editMessage.trim() === upd.message}>
                  {saveLabel}
                </Button>
              </div>
              <TranslationFields
                original={editMessage || upd.message}
                value={translations}
                onChange={onChangeTranslations}
              />
              <div className="flex justify-end">
                <Button variant="primary" size="xs" icon={<Check size={12} />}
                  onClick={onSaveTranslations}
                  loading={savingTranslations}>
                  {saveTranslationLabel}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Single incident row ────────────────────────────────────────────────── */
function IncidentRow({ incident }: { incident: Incident }) {
  const { t } = useTranslation("admin");
  const { language } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [titleTranslations, setTitleTranslations] = useState<Langs>(incident.translations ?? {});
  const [updateTranslations, setUpdateTranslations] = useState<Record<number, Langs>>(
    Object.fromEntries(incident.updates.map(u => [u.id, u.translations ?? {}]))
  );
  const [newMsg, setNewMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "incident" } | { kind: "update"; id: number } | null>(null);
  const [editTitle, setEditTitle] = useState(incident.title);
  const [editMessages, setEditMessages] = useState<Record<number, string>>(
    Object.fromEntries(incident.updates.map(u => [u.id, u.message]))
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
    mutationFn: (updateId: number) =>
      adminService.updateIncidentUpdate(updateId, { message: editMessages[updateId]?.trim() }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const saveUpdateTranslations = useMutation({
    mutationFn: (updateId: number) =>
      adminService.updateIncidentUpdate(updateId, { translations: updateTranslations[updateId] }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const resolveIncident = useMutation({
    mutationFn: () => adminService.updateIncident(incident.id, {
      status:     "resolved",
      resolvedAt: new Date().toISOString(),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  const addUpdate = useMutation({
    mutationFn: () => adminService.createIncidentUpdate(incident.id, newMsg.trim()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "incidents"] }); setNewMsg(""); },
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
    mutationFn: (data: { severity?: Severity; status?: Status }) =>
      adminService.updateIncident(incident.id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "incidents"] }),
  });

  return (
    <>
      {/* Header row */}
      <div className="flex items-center justify-between px-4 py-3 gap-3 flex-wrap cursor-pointer select-none"
        style={{
          background: "var(--color-ink-300)",
          borderBottom: open ? "1px solid var(--color-border)" : "1px solid transparent",
        }}
        onClick={() => setOpen(o => !o)}>
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SEV_COLOR[incident.severity] }} />
          <div className="min-w-0">
            <span className="font-semibold text-sm block truncate" style={{ color: "var(--color-txt-1)" }}>{localizedText(incident.title, incident.translations, language)}</span>
            <span className="font-mono text-[10px]" style={{ color: "var(--color-txt-4)" }}>{incident.displayId}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge label={incident.severity} color={SEV_COLOR[incident.severity]} />
          <Badge label={incident.status}   color={STA_COLOR[incident.status]} />
          <ChevronDown size={14} style={{
            color: "var(--color-txt-4)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 420ms cubic-bezier(0.4, 0, 0.2, 1)",
          }} />
        </div>
      </div>

      {/* Expanded body — grid-rows trick for smooth height animation */}
      <div style={{
        display: "grid",
        gridTemplateRows: open ? "1fr" : "0fr",
        transition: "grid-template-rows 420ms cubic-bezier(0.4, 0, 0.2, 1)",
        background: "var(--color-ink-200)",
      }}>
        <div style={{ overflow: "hidden" }}>
        <div className="px-4 py-4 flex flex-col gap-5">

          {/* Severity + Status selects */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5" style={{ color: "var(--color-txt-4)" }}>
                {t("status.severity")}
              </div>
              <select className={iS} value={incident.severity}
                onChange={e => updateMeta.mutate({ severity: e.target.value as Severity })}>
                <option value="minor">Minor</option>
                <option value="major">Major</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5" style={{ color: "var(--color-txt-4)" }}>
                {t("status.statusLabel")}
              </div>
              <select className={iS} value={incident.status}
                onChange={e => updateMeta.mutate({ status: e.target.value as Status })}>
                <option value="investigating">Investigating</option>
                <option value="identified">Identified</option>
                <option value="monitoring">Monitoring</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          {/* Title — primary + translations */}
          <div>
            <div className="font-mono text-[9px] tracking-widest uppercase mb-1" style={{ color: "var(--color-txt-4)" }}>
              {t("status.titleField")}
            </div>
            <div className="flex gap-2 mb-2">
              <input className={`${iS} flex-1`} value={editTitle}
                onChange={e => setEditTitle(e.target.value)} />
              <Button variant="primary" size="xs" icon={<Check size={12} />}
                onClick={() => saveIncidentTitle.mutate()}
                loading={saveIncidentTitle.isPending}
                disabled={!editTitle.trim() || editTitle.trim() === incident.title}>
                {t("status.save")}
              </Button>
            </div>
            <div className="font-mono text-[9px] tracking-widest uppercase mb-1" style={{ color: "var(--color-txt-4)" }}>
              {t("status.titleTranslations")}
            </div>
            <TranslationFields
              original={editTitle || incident.title}
              value={titleTranslations}
              onChange={setTitleTranslations}
            />
            <div className="flex justify-end mt-2">
              <Button variant="primary" size="xs" icon={<Check size={12} />}
                onClick={() => saveIncidentTranslations.mutate()}
                loading={saveIncidentTranslations.isPending}>
                {t("status.saveTitleTranslations")}
              </Button>
            </div>
          </div>

          {/* Updates */}
          <div>
            <div className="font-mono text-[9px] tracking-widest uppercase mb-2" style={{ color: "var(--color-txt-4)" }}>
              {t("status.updates")}
            </div>
            {incident.updates.length === 0 && (
              <div className="font-mono text-xs py-2" style={{ color: "var(--color-txt-4)" }}>
                {t("status.noUpdates")}
              </div>
            )}
            <div className="relative">
              {/* vertical timeline line */}
              {incident.updates.length > 0 && (
                <div className="absolute left-1.75 top-2 bottom-2" style={{ width: 1, background: "var(--color-border)" }} />
              )}
              {incident.updates.map(upd => (
                <UpdateRow
                  key={upd.id}
                  upd={upd}
                  editMessage={editMessages[upd.id] ?? upd.message}
                  onEditMessage={v => setEditMessages(prev => ({ ...prev, [upd.id]: v }))}
                  onSaveMessage={() => saveUpdateMessage.mutate(upd.id)}
                  savingMessage={saveUpdateMessage.isPending}
                  translations={updateTranslations[upd.id] ?? {}}
                  onChangeTranslations={v => setUpdateTranslations(prev => ({ ...prev, [upd.id]: v }))}
                  onSaveTranslations={() => saveUpdateTranslations.mutate(upd.id)}
                  savingTranslations={saveUpdateTranslations.isPending}
                  onDelete={() => setDeleteTarget({ kind: "update", id: upd.id })}
                  saveLabel={t("status.save")}
                  saveTranslationLabel={t("status.saveMessageTranslation")}
                />
              ))}
            </div>

            {/* Add update */}
            <div className="flex gap-2 mt-1">
              <input className={`${iS} flex-1`} value={newMsg}
                placeholder={t("status.newUpdatePlaceholder")}
                onChange={e => setNewMsg(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && newMsg.trim()) addUpdate.mutate(); }} />
              <Button variant="secondary" size="xs" icon={<Plus size={12} />}
                onClick={() => addUpdate.mutate()} loading={addUpdate.isPending} disabled={!newMsg.trim()}>
                {t("status.add")}
              </Button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            {incident.status !== "resolved" && (
              <Button variant="primary" size="xs" icon={<Check size={12} />}
                onClick={() => resolveIncident.mutate()} loading={resolveIncident.isPending}>
                {t("status.markResolved")}
              </Button>
            )}
            <Button variant="danger" size="xs" icon={<Trash size={12} />}
              onClick={() => setDeleteTarget({ kind: "incident" })}>
              {t("status.deleteIncident")}
            </Button>
          </div>
        </div>
        </div>
      </div>

      {/* Confirm dialogs */}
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

/* ─── Page ───────────────────────────────────────────────────────────────── */
export default function AdminStatusPage() {
  const { t } = useTranslation("admin");
  const [showNew, setShowNew] = useState(false);

  const { data: incidents = [], isLoading } = useQuery<Incident[]>({
    queryKey: ["admin", "incidents"],
    queryFn: () => adminService.getAdminIncidents().then(r => r.data),
  });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Zap size={18} />}
          title={t("status.pageTitle")}
          subtitle={t("status.subtitle")}
          action={
            <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setShowNew(v => !v)}>
              {t("status.newIncident")}
            </Button>
          }
        />

        <InfoBanner text={t("status.info")} />

        <section>
          <SectionHeader num="01" title={t("status.sectionList")} />

          {showNew && <NewIncidentForm onClose={() => setShowNew(false)} />}

          {isLoading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : incidents.length === 0 ? (
            <div className="px-5 py-10 text-center font-mono text-sm"
              style={{ color: "var(--color-txt-4)", background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
              {t("status.noIncidents")}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {incidents.map(inc => (
                <div key={inc.id} style={{ border: "1px solid var(--color-border)" }}>
                  <IncidentRow incident={inc} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
