import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SidePanel, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { deckService } from "@tapizlabs/sdk/decks";
import { useSubjectAssistants } from "../../../subjects";
import { UserInitialsAvatar } from "../../../../shared/components/layout/avatar/UserInitialsAvatar";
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
 * Mirrors the documents `ShareDialog` deliberately: same SidePanel composition, same two-step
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

  const loadingShares = shares === null && !sharesError;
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
    <SidePanel
      isOpen={open}
      onClose={onClose}
      title={t("share.title")}
      subtitle={deckTitle}
      icon={<Icon.Users size={18} className="text-primary-300" />}
      closeLabel={t("share.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            icon={<Icon.Users size={14} />}
            loading={busy}
            disabled={assistantId == null || loadingShares || sharesError || membersError}
            onClick={() => void submit()}
          >
            {t("share.confirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose}>
            {t("share.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="rounded-2xl border border-border/45 bg-ink-200/35 p-3.5">
          <span className="mb-3 block text-xs font-semibold uppercase tracking-[0.08em] text-txt-4">
            {t("share.sharedWith")}
          </span>
          {loadingShares ? (
            <div className="rounded-xl bg-ink-100/40 px-3 py-4 text-center text-xs text-txt-3">
              {t("list.loading")}
            </div>
          ) : sharesError ? (
            <div className="rounded-xl bg-warn/10 px-3 py-4 text-center text-xs text-warn">
              {t("share.loadError", "Unable to load shares. Try again.")}
            </div>
          ) : shares && shares.length === 0 ? (
            <div className="rounded-xl bg-ink-100/40 px-3 py-4 text-center text-xs text-txt-3">
              {t("share.noShares")}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {shares?.map((s) => (
                <li
                  key={s.assistantId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/45 bg-ink-300/70 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserInitialsAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-txt-1">
                        {s.firstName} {s.lastName}
                      </p>
                      <p className="truncate text-xs text-txt-3">
                        {s.email} · {t(`share.permission.${s.permission}`)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-txt-4 transition-colors hover:bg-warn/10 hover:text-warn disabled:opacity-40"
                    title={t("share.removeAccess")}
                    disabled={removingId === s.assistantId}
                    onClick={() => void remove(s.assistantId)}
                  >
                    <Icon.X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-border/45 bg-ink-200/35 p-3.5">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-txt-4">
            {t("share.newShare")}
          </span>

          <label className="text-xs text-txt-3" htmlFor="deck-share-member">
            {t("share.member")}
          </label>
          <Select
            id="deck-share-member"
            value={assistantId ?? ""}
            onChange={(e) => setAssistantId(Number(e.target.value) || null)}
          >
            <option value="">{t("share.choose")}</option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>
                {m.firstName} {m.lastName} · {m.email}
              </option>
            ))}
          </Select>

          <label className="text-xs text-txt-3" htmlFor="deck-share-permission">
            {t("share.permissionLabel")}
          </label>
          <Select
            id="deck-share-permission"
            value={permission}
            onChange={(e) => setPermission(e.target.value as DeckSharePermission)}
          >
            <option value="edit">{t("share.permission.edit")}</option>
            <option value="view">{t("share.permission.view")}</option>
          </Select>

          {/* Every subject assistant can already open the deck, so a `view` share adds nothing on
              its own. Saying so here prevents the "I shared it but nothing changed" confusion. */}
          <p className="text-xs leading-5 text-txt-4">{t("share.subjectHint")}</p>
        </div>
      </div>
    </SidePanel>
  );
}
