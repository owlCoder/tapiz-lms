import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { PostEditor } from "../../../posts/components/PostEditor";
import * as Icon from "../../../../shared/components/icons";
import type { PracticalActivitySummaryDto } from "../../models/PracticalActivity";

function isJsonContent(s: string) {
  try { const p = JSON.parse(s); return p && typeof p === "object"; } catch { return false; }
}

interface Props {
  subjectId: number;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function isUploadOpen(a: PracticalActivitySummaryDto) {
  const now = new Date();
  if (a.uploadsOpenAt && new Date(a.uploadsOpenAt) > now) return false;
  if (a.uploadsCloseAt && new Date(a.uploadsCloseAt) < now) return false;
  return true;
}

export function StudentPracticalView({ subjectId }: Props) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: qk.practicalActivities(subjectId),
    queryFn: () => practicalService.list(subjectId).then(r => r.data),
  });

  const [openId, setOpenId] = useState<number | null>(null);

  if (isLoading) return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-20" /></div>
              <Skeleton className="h-3 w-64" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );

  if (activities.length === 0) {
    return (
      <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
        <Icon.FileUpload size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
        <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema dostupnih aktivnosti.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map(a => (
        <div key={a.id}>
          <div
            className="px-4 py-3 cursor-pointer"
            style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
            onClick={() => setOpenId(openId === a.id ? null : a.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{a.title}</p>
                  <span className="text-[10px] px-1.5 py-0.5 font-mono"
                    style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-3)" }}>
                    {a.activityType}
                  </span>
                  {isUploadOpen(a) && (
                    <span className="text-[10px] px-1.5 py-0.5"
                      style={{ background: "rgba(77,214,163,0.1)", border: "1px solid var(--color-good)", color: "var(--color-good)" }}>
                      Upload otvoren
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 text-xs" style={{ color: "var(--color-txt-4)" }}>
                  <span>Upload: {formatDate(a.uploadsOpenAt)} — {formatDate(a.uploadsCloseAt)}</span>
                  <span>{a.attachmentCount} fajlova zadatka</span>
                </div>
              </div>
              <Icon.ChevronDown
                size={14}
                style={{
                  color: "var(--color-txt-4)",
                  transform: openId === a.id ? "rotate(180deg)" : "none",
                  transition: "transform 0.15s",
                }}
              />
            </div>
          </div>

          {openId === a.id && <ActivityDetailExpanded activityId={a.id} uploadOpen={isUploadOpen(a)} />}
        </div>
      ))}
    </div>
  );
}

function ActivityDetailExpanded({ activityId, uploadOpen }: { activityId: number; uploadOpen: boolean }) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<number | null>(null);

  const { data: activity, isLoading: actLoading } = useQuery({
    queryKey: qk.practicalActivity(activityId),
    queryFn: () => practicalService.get(activityId).then(r => r.data),
  });

  const { data: submission, isLoading: subLoading } = useQuery({
    queryKey: qk.mySubmission(activityId),
    queryFn: () => practicalService.getMySubmission(activityId).then(r => r.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadFile(activityId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.mySubmission(activityId) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.deleteFile(activityId, fileId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.mySubmission(activityId) });
      setConfirmDeleteFileId(null);
    },
  });

  const downloadAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) => practicalService.getAttachmentDownloadUrl(attachmentId).then(r => r.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  const downloadFileMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then(r => r.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  if (actLoading || subLoading) {
    return (
      <div
        className="px-4 py-4 space-y-3 animate-pulse"
        style={{ background: "var(--color-ink-400)", borderBottom: "1px solid var(--color-border-hi)", borderLeft: "1px solid var(--color-border-hi)", borderRight: "1px solid var(--color-border-hi)" }}
      >
        <Skeleton className="h-3 w-48" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  if (!activity) return null;

  return (
    <div
      className="px-4 py-4 space-y-4"
      style={{ background: "var(--color-ink-400)", borderBottom: "1px solid var(--color-border-hi)", borderLeft: "1px solid var(--color-border-hi)", borderRight: "1px solid var(--color-border-hi)" }}
    >
      {activity.description && (
        <div>
          <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-txt-3)" }}>Opis zadatka</p>
          {isJsonContent(activity.description)
            ? <PostEditor content={activity.description} onChange={() => {}} readOnly />
            : <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--color-txt-2)" }}>{activity.description}</p>
          }
        </div>
      )}

      {activity.attachments.length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-txt-3)" }}>Fajlovi zadatka</p>
          <div className="space-y-1">
            {activity.attachments.map(att => (
              <div key={att.id} className="flex items-center justify-between px-3 py-2"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
                <div>
                  <p className="text-xs font-medium" style={{ color: "var(--color-txt-1)" }}>{att.fileName}</p>
                  <p className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>{formatBytes(att.size)}</p>
                </div>
                <Button size="xs" variant="ghost" icon={<Icon.Download size={12} />}
                  loading={downloadAttachmentMutation.isPending}
                  onClick={() => downloadAttachmentMutation.mutate(att.id)} title={t("practical.downloadTitle")} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold" style={{ color: "var(--color-txt-3)" }}>Vaša predaja</p>
          {uploadOpen && (
            <>
              <input ref={fileInputRef} type="file" className="hidden" onChange={e => {
                const f = e.target.files?.[0];
                if (f) uploadMutation.mutate(f);
                e.target.value = "";
              }} />
              <Button size="xs" variant="ghost" icon={<Icon.Plus size={12} />}
                loading={uploadMutation.isPending}
                onClick={() => fileInputRef.current?.click()}>
                {t("practical.addFile")}
              </Button>
            </>
          )}
        </div>

        {!submission || submission.files.length === 0 ? (
          <p className="text-xs py-3 text-center" style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}>
            {uploadOpen ? "Niste predali nijedan fajl." : "Predaja je zatvorena."}
          </p>
        ) : (
          <div className="space-y-1">
            {submission.files.map(f => (
              <div key={f.id} className="flex items-center justify-between px-3 py-2"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
                <div>
                  <p className="text-xs font-medium" style={{ color: "var(--color-txt-1)" }}>{f.fileName}</p>
                  <p className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>{formatBytes(f.size)}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="xs" variant="ghost" icon={<Icon.Download size={12} />}
                    loading={downloadFileMutation.isPending}
                    onClick={() => downloadFileMutation.mutate(f.id)} title={t("practical.downloadTitle")} />
                  {uploadOpen && (
                    <Button size="xs" variant="outline-danger" icon={<Icon.Trash size={12} />}
                      onClick={() => setConfirmDeleteFileId(f.id)} title={t("practical.deleteFileTitle")} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {submission && submission.score !== null && (
          <div className="mt-3 px-3 py-2" style={{ background: "rgba(77,214,163,0.06)", border: "1px solid var(--color-good)" }}>
            <p className="text-xs font-semibold" style={{ color: "var(--color-good)" }}>
              Ocena: {submission.score} bod.
            </p>
            {submission.comment && (
              <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-2)" }}>{submission.comment}</p>
            )}
          </div>
        )}
      </div>

      {confirmDeleteFileId !== null && (
        <ConfirmDialog
          title={t("practical.studentDeleteFileTitle")}
          description={t("practical.studentDeleteFileConfirmDesc")}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteFileId)}
          onCancel={() => setConfirmDeleteFileId(null)}
        />
      )}
    </div>
  );
}
