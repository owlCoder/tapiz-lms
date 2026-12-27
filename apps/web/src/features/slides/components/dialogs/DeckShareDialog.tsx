import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { deckService } from "@tapizlabs/sdk/decks";
import { useSubjectAssistants } from "../../../subjects";
import { AccessShareDialog } from "../../../../shared/components/overlays/AccessShareDialog";
import { useToast } from "../../../../shared/hooks/useToast";
import type { DeckShareListItem, DeckSharePermission } from "../../models";

interface DeckShareDialogProps {
  open: boolean;
  deckId: number;
  deckTitle: string;
  subjectId: number;
  /** Excluded from the recipient list — the owner already has full access. */
  ownerAssistantId: number;
  onClose: () => void;
  /** Grants the share and invalidates the deck tree (see `useDeckTreeMutations`). */
  onShare: (assistantId: number, permission: DeckSharePermission) => Promise<void>;
  onUnshare: (assistantId: number) => Promise<void>;
}

/**
 * Owner-only panel for granting edit/view on a single deck.
 *
 * Draws the same dialog as the documents `ShareDialog` deliberately: the same two-step
 * (pick member, pick permission) flow, so the two tools read as one product. The reason a share
 * still exists now that every subject assistant can edit a deck is that a deliberate `view` row
 * created here can restrict a member to presentation-only access.
 */
export function DeckShareDialog({
  open,
  deckId,
  deckTitle,
  subjectId,
  ownerAssistantId,
  onClose,
  onShare,
  onUnshare,
}: DeckShareDialogProps) {
  const { t } = useTranslation("slides");
  const { showToast } = useToast();
  const { data: members = [], isError: membersError } = useSubjectAssistants(open ? subjectId : null);

  // null = not loaded yet, [] = loaded and empty. Keeps the skeleton distinct from "no shares".
  const [shares, setShares] = useState<DeckShareListItem[] | null>(null);
  const [sharesError, setSharesError] = useState(false);
  const [assistantId, setAssistantId] = useState<number | null>(null);
  const [permission, setPermission] = useState<DeckSharePermission>("edit");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  /*
   * No reset of `shares` here: the panel is mounted per deck (keyed by `deckId` at the call site),
   * so a different deck gets fresh state rather than needing a synchronous setState in the effect.
   */
  useEffect(() => {
    if (!open) return;
    let active = true;
    deckService.getShares(deckId)
      .then((r) => { if (active) { setShares(r.data); setSharesError(false); } })
      .catch(() => { if (active) setSharesError(true); });
    return () => { active = false; };
  }, [open, deckId]);

  const sharedIds = new Set((shares ?? []).map((s) => s.assistantId));
  // Everyone on the subject except the owner and whoever already holds a share.
  const candidates = members.filter((m) => m.id !== ownerAssistantId && !sharedIds.has(m.id));

  const submit = async () => {
    if (assistantId == null) return;
    setBusy(true);
    try {
      await onShare(assistantId, permission);
      const r = await deckService.getShares(deckId);
      setShares(r.data);
      setAssistantId(null);
      showToast(t("share.success"), true);
    } catch {
      showToast(t("share.error"), false);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setRemovingId(id);
    try {
      await onUnshare(id);
      setShares((prev) => prev?.filter((s) => s.assistantId !== id) ?? prev);
      showToast(t("share.removeSuccess"), true);
    } catch {
      showToast(t("share.removeError"), false);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <AccessShareDialog<DeckSharePermission>
      open={open}
      labels={{
        title: t("share.title"),
        subtitle: deckTitle,
        sharedWith: t("share.sharedWith"),
        noShares: t("share.noShares"),
        loading: t("list.loading"),
        loadError: t("share.loadError"),
        member: t("share.member"),
        choose: t("share.choose"),
        permission: t("share.permissionLabel"),
        confirm: t("share.confirm"),
        cancel: t("share.cancel"),
        remove: t("share.removeAccess"),
        // Every subject assistant can already open the deck, so a `view` share adds nothing on
        // its own. Saying so here prevents the "I shared it but nothing changed" confusion.
        hint: t("share.subjectHint"),
      }}
      shares={shares && shares.map((s) => ({
        assistantId: s.assistantId,
        name: `${s.firstName} ${s.lastName}`,
        email: s.email,
        permissionLabel: t(`share.permission.${s.permission}`),
      }))}
      loadError={sharesError || membersError}
      candidates={candidates.map((m) => ({ id: m.id, label: `${m.firstName} ${m.lastName} · ${m.email}` }))}
      permissions={[{ value: "edit", label: t("share.permission.edit") }, { value: "view", label: t("share.permission.view") }]}
      assistantId={assistantId}
      permission={permission}
      busy={busy}
      removingId={removingId}
      onAssistantChange={setAssistantId}
      onPermissionChange={setPermission}
      onSubmit={() => void submit()}
      onRemove={(id) => void remove(id)}
      onClose={onClose}
    />
  );
}
