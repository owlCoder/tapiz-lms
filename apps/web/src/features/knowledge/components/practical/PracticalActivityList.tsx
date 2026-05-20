import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { PostEditor } from "../../../posts/components/PostEditor";
import * as Icon from "../../../../shared/components/icons";
import { PracticalActivityDetail } from "./PracticalActivityDetail";
import type { PracticalActivityDetailDto, PracticalActivitySummaryDto } from "../../models/PracticalActivity";

const ACTIVITY_TYPES = ["kolokvijum", "popravni kolokvijum", "domaći", "projekat", "ostalo"];

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function isoLocal(d: string | null) {
  if (!d) return "";
  const dt = new Date(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

interface Props {
  subjectId: number;
}

interface ActivityFormState {
  title: string;
  activityType: string;
  description: string;
  visibleFrom: string;
  uploadsOpenAt: string;
  uploadsCloseAt: string;
  maxFileSizeMb: string;
  allowedMimeTypes: string[];
}

const emptyForm = (): ActivityFormState => ({
  title: "",
  activityType: "kolokvijum",
  description: "",
  visibleFrom: "",
  uploadsOpenAt: "",
  uploadsCloseAt: "",
  maxFileSizeMb: "10",
  allowedMimeTypes: [],
});

function formFromDetail(d: PracticalActivityDetailDto): ActivityFormState {
  return {
    title: d.title,
    activityType: d.activityType,
    description: d.description,
    visibleFrom: isoLocal(d.visibleFrom),
    uploadsOpenAt: isoLocal(d.uploadsOpenAt),
    uploadsCloseAt: isoLocal(d.uploadsCloseAt),
    maxFileSizeMb: String(d.maxFileSizeMb),
    allowedMimeTypes: d.allowedMimeTypes,
  };
}

function SkeletonActivityList() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-32" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-72" />
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PracticalActivityList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ActivityFormState>(emptyForm());
  const [confirmDelete, setConfirmDelete] = useState<PracticalActivitySummaryDto | null>(null);

  const { data: activities = [], isLoading } = useQuery({
    queryKey: qk.practicalActivities(subjectId),
    queryFn: () => practicalService.list(subjectId).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => practicalService.create(subjectId, {
      title: form.title,
      activityType: form.activityType,
      description: form.description,
      visibleFrom: form.visibleFrom || undefined,
      uploadsOpenAt: form.uploadsOpenAt || undefined,
      uploadsCloseAt: form.uploadsCloseAt || undefined,
      maxFileSizeMb: parseInt(form.maxFileSizeMb) || 10,
      allowedMimeTypes: form.allowedMimeTypes,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      setFormMode(null);
      setForm(emptyForm());
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => practicalService.update(editingId!, {
      title: form.title,
      activityType: form.activityType,
      description: form.description,
      visibleFrom: form.visibleFrom || null,
      uploadsOpenAt: form.uploadsOpenAt || null,
      uploadsCloseAt: form.uploadsCloseAt || null,
      maxFileSizeMb: parseInt(form.maxFileSizeMb) || 10,
      allowedMimeTypes: form.allowedMimeTypes,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      qc.invalidateQueries({ queryKey: qk.practicalActivity(editingId!) });
      setFormMode(null);
      setEditingId(null);
      setForm(emptyForm());
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => practicalService.delete(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      if (selectedId === id) setSelectedId(null);
      setConfirmDelete(null);
    },
  });

  const openEdit = async (id: number) => {
    setLoadingEditId(id);
    try {
      const detail = await practicalService.get(id).then(r => r.data);
      setEditingId(id);
      setForm(formFromDetail(detail));
      setFormMode("edit");
    } finally {
      setLoadingEditId(null);
    }
  };

  const cancelForm = () => {
    setFormMode(null);
    setEditingId(null);
    setForm(emptyForm());
  };

  if (isLoading) return <SkeletonActivityList />;

  if (selectedId) {
    const activity = activities.find(a => a.id === selectedId);
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" icon={<Icon.ChevronLeft size={13} />} onClick={() => setSelectedId(null)}>
          {t("practical.allActivities")}
        </Button>
        {activity && <PracticalActivityDetail activityId={selectedId} subjectId={subjectId} />}
      </div>
    );
  }

  const inputStyle = { background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" };
  const labelStyle = { color: "var(--color-txt-3)" };
  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-2)" }}>
          {t("practical.title", { count: activities.length })}
        </h3>
        {!formMode && (
          <Button icon={<Icon.Plus size={15} />} onClick={() => { setForm(emptyForm()); setFormMode("create"); }}>
            {t("practical.new")}
          </Button>
        )}
      </div>

      {formMode && (
        <div
          className="p-4 space-y-4"
          style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-primary-300)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-8 h-8 shrink-0"
              style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
            >
              <Icon.FileUpload size={14} style={{ color: "var(--color-primary-300)" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {formMode === "edit" ? t("practical.editTitle") : t("practical.newTitle")}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.nameLabel")}</label>
            <input
              autoFocus
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 text-sm outline-none"
              style={inputStyle}
              placeholder={t("practical.namePlaceholder")}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.typeLabel")}</label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, activityType: t }))}
                  className="px-2.5 py-1 text-xs"
                  style={{
                    background: form.activityType === t ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                    border: `1px solid ${form.activityType === t ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                    color: form.activityType === t ? "var(--color-primary-300)" : "var(--color-txt-3)",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.descLabel")}</label>
            <PostEditor
              content={form.description}
              onChange={val => setForm(f => ({ ...f, description: val }))}
              placeholder={t("practical.descPlaceholder")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.visibleFrom")}</label>
              <input type="datetime-local" value={form.visibleFrom}
                onChange={e => setForm(f => ({ ...f, visibleFrom: e.target.value }))}
                className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.uploadFrom")}</label>
              <input type="datetime-local" value={form.uploadsOpenAt}
                onChange={e => setForm(f => ({ ...f, uploadsOpenAt: e.target.value }))}
                className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.uploadUntil")}</label>
              <input type="datetime-local" value={form.uploadsCloseAt}
                onChange={e => setForm(f => ({ ...f, uploadsCloseAt: e.target.value }))}
                className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={labelStyle}>{t("practical.maxFileSize")}</label>
              <input type="number" min={1} max={100} value={form.maxFileSizeMb}
                onChange={e => setForm(f => ({ ...f, maxFileSizeMb: e.target.value }))}
                className="w-full px-3 py-2 text-sm outline-none" style={inputStyle} />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
            <Button
              size="sm"
              icon={<Icon.Check size={13} />}
              disabled={!form.title.trim()}
              loading={isPending}
              onClick={() => formMode === "edit" ? updateMutation.mutate() : createMutation.mutate()}
            >
              {formMode === "edit" ? t("practical.saveChanges") : t("practical.createActivity")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon.X size={13} />}
              onClick={cancelForm}
              disabled={isPending}
            >
              {t("practical.cancel")}
            </Button>
          </div>
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("practical.deleteTitle")}
          description={t("practical.deleteDesc", { name: confirmDelete.title })}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {activities.length === 0 && !formMode ? (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.FileUpload size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("practical.empty")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {activities.map(a => (
            <div
              key={a.id}
              className="px-4 py-3"
              style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{a.title}</p>
                    <span className="text-[10px] px-1.5 py-0.5 font-mono"
                      style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-3)" }}>
                      {a.activityType}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--color-txt-4)" }}>
                    <span>{t("practical.submissions", { count: a.submissionCount })}</span>
                    <span>{t("practical.attachments", { count: a.attachmentCount })}</span>
                    <span>{t("practical.uploadRange", { from: formatDate(a.uploadsOpenAt), to: formatDate(a.uploadsCloseAt) })}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.ChevronRight size={12} />}
                    onClick={() => setSelectedId(a.id)}
                    title={t("practical.open")}
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={loadingEditId === a.id ? undefined : <Icon.Edit size={12} />}
                    loading={loadingEditId === a.id}
                    onClick={() => openEdit(a.id)}
                    title={t("practical.edit")}
                  />
                  <Button
                    size="xs"
                    variant="outline-danger"
                    icon={<Icon.Trash size={12} />}
                    onClick={() => setConfirmDelete(a)}
                    title={t("practical.delete")}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
