import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { SidePanel, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useSubjectAssistants } from "../../subjects";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { useToast } from "../../../shared/hooks/useToast";
import type { SharePermission } from "../models/DocumentDto";
import type { DocumentShareListItem } from "../models/DocumentDto";
import { documentService } from "@tapizlabs/sdk/documents";

interface Props {
  open: boolean;
  /** When provided (document share), existing shares are fetched and listed. Folders don't support this yet. */
  documentId?: number;
  subjectId: number;
  /** Excluded from the recipient list (the current owner). */
  ownerAssistantId: number;
  onClose: () => void;
  onShare: (assistantId: number, permission: SharePermission) => Promise<void>;
  onUnshare: (assistantId: number) => Promise<void>;
}

/** Owner-only dialog: shows current shares (documents only), allows removing access, and sharing with new members. */
export function ShareDialog({ open, documentId, subjectId, ownerAssistantId, onClose, onShare, onUnshare }: Props) {
  const { t } = useTranslation("documents");
  const { showToast } = useToast();
  const { data: members = [] } = useSubjectAssistants(open ? subjectId : null);

  // null = not yet loaded, [] = loaded but empty
  const [shares, setShares] = useState<DocumentShareListItem[] | null>(null);
  const [assistantId, setAssistantId] = useState<number | null>(null);
  const [permission, setPermission] = useState<SharePermission>("view");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    if (!open || documentId == null) return;
    documentService.getShares(documentId)
      .then((r) => setShares(r.data))
      .catch(() => setShares([]));
  }, [open, documentId]);

  const loadingShares = shares === null && open && documentId != null;

  const sharedAssistantIds = new Set((shares ?? []).map((s) => s.assistantId));
  const candidates = members.filter((m) => m.id !== ownerAssistantId && !sharedAssistantIds.has(m.id));

  const submit = async () => {
    if (assistantId == null) return;
    setBusy(true);
    try {
      await onShare(assistantId, permission);
      showToast(t("share.success"), true);
      if (documentId != null) {
        const r = await documentService.getShares(documentId);
        setShares(r.data);
      }
      setAssistantId(null);
    } catch {
      showToast(t("share.error"), false);
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (asstId: number) => {
    setRemovingId(asstId);
    try {
      await onUnshare(asstId);
      showToast(t("share.removeSuccess"), true);
      setShares((prev) => prev ? prev.filter((s) => s.assistantId !== asstId) : prev);
    } catch {
      showToast(t("share.removeError"), false);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <SidePanel
      isOpen={open}
      onClose={onClose}
      title={t("share.title")}
      subtitle={t("share.subtitle")}
      icon={<Icon.Users size={18} className="text-primary-300" />}
      closeLabel={t("actions.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            icon={<Icon.Users size={14} />}
            loading={busy}
            disabled={assistantId == null}
            onClick={submit}
          >
            {t("share.confirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose}>{t("actions.cancel")}</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* existing shares - documents only */}
        {documentId != null && (
          <>
            <div className="rounded-2xl border border-border/45 bg-ink-200/35 p-3.5">
              <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.08em] text-txt-4">
                {t("share.sharedWith")}
              </label>
              {loadingShares ? (
                <div className="rounded-xl bg-ink-100/40 px-3 py-4 text-center text-xs text-txt-3">{t("loading")}</div>
              ) : !shares || shares.length === 0 ? (
                <div className="rounded-xl bg-ink-100/40 px-3 py-4 text-center text-xs text-txt-3">{t("share.noShares")}</div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {shares.map((s) => (
                    <li
                      key={s.assistantId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/45 bg-ink-300/70 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UserInitialsAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-txt-1">{s.firstName} {s.lastName}</p>
                          <p className="truncate text-xs text-txt-3">{s.email} · {t(`permission.${s.permission}`)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-txt-4 transition-colors hover:bg-warn/10 hover:text-warn disabled:opacity-40"
                        title={t("share.removeAccess")}
                        disabled={removingId === s.assistantId}
                        onClick={() => void handleRemove(s.assistantId)}
                      >
                        <Icon.X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {/* add new share */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border/45 bg-ink-200/35 p-3.5">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-txt-4">{t("share.newShare")}</label>
          <label className="text-xs text-txt-3">{t("share.member")}</label>
          <Select value={assistantId ?? ""} onChange={(e) => setAssistantId(Number(e.target.value) || null)}>
            <option value="">{t("share.choose")}</option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>{m.firstName} {m.lastName} · {m.email}</option>
            ))}
          </Select>

          <label className="text-xs text-txt-3">{t("share.permission")}</label>
          <Select value={permission} onChange={(e) => setPermission(e.target.value as SharePermission)}>
            <option value="view">{t("permission.view")}</option>
            <option value="edit">{t("permission.edit")}</option>
          </Select>
        </div>
      </div>
    </SidePanel>
  );
}
