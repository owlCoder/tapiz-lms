import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSubjectAssistants } from "../../subjects";
import { AccessShareDialog } from "../../../shared/components/overlays/AccessShareDialog";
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
    <AccessShareDialog<SharePermission>
      open={open}
      labels={{
        title: t("share.title"),
        subtitle: t("share.subtitle"),
        sharedWith: t("share.sharedWith"),
        noShares: t("share.noShares"),
        loading: t("loading"),
        loadError: t("share.error"),
        member: t("share.member"),
        choose: t("share.choose"),
        permission: t("share.permission"),
        confirm: t("share.confirm"),
        cancel: t("actions.cancel"),
        remove: t("share.removeAccess"),
      }}
      shares={documentId == null ? undefined : shares && shares.map((s) => ({
        assistantId: s.assistantId,
        name: `${s.firstName} ${s.lastName}`,
        email: s.email,
        permissionLabel: t(`permission.${s.permission}`),
      }))}
      candidates={candidates.map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName} · ${m.email}` }))}
      permissions={[{ value: "view", label: t("permission.view") }, { value: "edit", label: t("permission.edit") }]}
      assistantId={assistantId}
      permission={permission}
      busy={busy}
      removingId={removingId}
      onAssistantChange={setAssistantId}
      onPermissionChange={setPermission}
      onSubmit={() => void submit()}
      onRemove={(id) => void handleRemove(id)}
      onClose={onClose}
    />
  );
}
