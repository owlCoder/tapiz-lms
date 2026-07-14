import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { MailboxMessageBodyDto, MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import {
  useDeleteMailMessages,
  useMailAccounts,
  useMailFolders,
  useMailMessages,
  useSyncMailFolder,
} from "../hooks/useMailbox";
import { AccountList } from "./AccountList";
import { FolderList } from "./FolderList";
import { MessageList } from "./MessageList";
import { MessageDetail } from "./MessageDetail";
import { quotePlainText, stripHtml } from "../utils/quoteText";
import { AddAccountForm } from "./AddAccountForm";
import { ComposeModal, type ComposeState } from "./ComposeModal";

const PAGE_SIZE = 10;
// Mailbox messages are served from the mailbox service's DB cache (see useMailMessages),
// which only refreshes when a Sync runs — so the inbox needs its own auto-sync heartbeat
// instead of relying on the user to click "Sync" every time.
const AUTO_SYNC_INTERVAL_MS = 60_000;

export function MailWorkspace() {
  const { t } = useTranslation("mail");
  const { data: accounts = [], isLoading: isLoadingAccounts } = useMailAccounts();

  const [explicitAccountId, setExplicitAccountId] = useState<number | null>(null);
  const [explicitFolderId, setExplicitFolderId] = useState<number | null>(null);
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [selectedUids, setSelectedUids] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [composeState, setComposeState] = useState<ComposeState | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Derive the effective selection during render (no effect needed): fall back to the
  // first account/folder once data loads, without an explicit user pick yet.
  const selectedAccountId = explicitAccountId ?? accounts[0]?.id ?? null;

  const { data: folders = [] } = useMailFolders(selectedAccountId);

  const selectedFolderId = explicitFolderId ?? folders[0]?.id ?? null;

  const {
    data: messagesResult, isLoading: isLoadingMessages,
  } = useMailMessages(selectedAccountId, selectedFolderId, page, PAGE_SIZE);
  const { mutate: syncFolder, isPending: isSyncing } = useSyncMailFolder();
  const { mutate: deleteMessages, isPending: isBulkDeleting } = useDeleteMailMessages();

  // Auto-sync on open and periodically thereafter — the message list is served from a DB
  // cache that a Sync call refreshes, so without this the inbox looks stale until the user
  // manually clicks "Sync".
  useEffect(() => {
    if (selectedAccountId === null || selectedFolderId === null) return;
    syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId });
    const interval = setInterval(() => {
      syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId });
    }, AUTO_SYNC_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, selectedFolderId]);

  const messages = messagesResult?.messages ?? [];
  const total = messagesResult?.total ?? 0;
  const selectedMessage = messages.find((m) => m.uid === selectedUid) ?? null;

  const handleSelectAccount = (accountId: number) => {
    setExplicitAccountId(accountId);
    setExplicitFolderId(null);
    setSelectedUid(null);
    setSelectedUids(new Set());
    setPage(1);
  };

  const handleSelectFolder = (folderId: number) => {
    setExplicitFolderId(folderId);
    setSelectedUid(null);
    setSelectedUids(new Set());
    setPage(1);
  };

  const handleSync = () => {
    if (selectedAccountId === null || selectedFolderId === null) return;
    syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId });
  };

  const handleToggleSelect = (uid: number) => {
    setSelectedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid); else next.add(uid);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    setSelectedUids((prev) => {
      const allSelected = messages.length > 0 && messages.every((m) => prev.has(m.uid));
      return allSelected ? new Set() : new Set(messages.map((m) => m.uid));
    });
  };

  const handleConfirmBulkDelete = () => {
    if (selectedAccountId === null || selectedFolderId === null) return;
    // Always permanent — see MessageDetail's handleConfirmDelete for why.
    deleteMessages(
      {
        accountId: selectedAccountId,
        folderId: selectedFolderId,
        uids: Array.from(selectedUids),
        permanent: true,
      },
      {
        onSuccess: () => {
          if (selectedUid !== null && selectedUids.has(selectedUid)) setSelectedUid(null);
          setSelectedUids(new Set());
          setConfirmBulkDelete(false);
        },
      },
    );
  };

  const handleReply = (
    message: MailboxMessageDto,
    body: MailboxMessageBodyDto | undefined,
    mode: "reply" | "forward",
  ) => {
    if (selectedAccountId === null) return;
    const sender = message.fromName || message.fromAddress;
    const when = message.messageDate ? new Date(message.messageDate).toLocaleString() : "";
    const originalText = body?.text || (body?.html ? stripHtml(body.html) : "") || message.snippet || "";
    const header = `${when ? `${when}, ` : ""}${sender} ${t("compose.wrote")}:`;
    const quoted = `\n\n${header}\n${quotePlainText(originalText)}`;

    setComposeState({
      accountId: selectedAccountId,
      to: mode === "reply" ? message.fromAddress : "",
      subject: mode === "reply"
        ? (message.subject?.startsWith("Re:") ? message.subject : `Re: ${message.subject ?? ""}`)
        : (message.subject?.startsWith("Fwd:") ? message.subject : `Fwd: ${message.subject ?? ""}`),
      inReplyTo: mode === "reply" ? String(message.uid) : undefined,
      body: quoted,
    });
  };

  if (!isLoadingAccounts && accounts.length === 0) {
    return (
      <div className="flex justify-center py-14">
        <div className="relative w-full max-w-lg overflow-hidden rounded-xl border border-border bg-ink-200 px-8 py-12 text-center">
          {/* Soft brand glow behind the icon */}
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-40 w-80 -translate-x-1/2"
            style={{
              background:
                "radial-gradient(ellipse at center, color-mix(in srgb, var(--color-primary-300) 10%, transparent) 0%, transparent 70%)",
            }}
          />
          <div className="relative flex flex-col items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-tint-lavender text-primary-300">
              <Icon.Mail size={24} />
            </span>
            <div>
              <p className="text-[15px] font-semibold text-txt-1">{t("empty.title")}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-txt-3">{t("empty.description")}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {["Gmail", "Outlook", "IMAP"].map((p) => (
                <span key={p} className="rounded-full border border-border bg-ink-300 px-2.5 py-0.5 text-[11px] font-medium text-txt-3">
                  {p}
                </span>
              ))}
            </div>
            <Button type="button" icon={<Icon.Plus size={14} />} onClick={() => setShowAddAccount(true)}>
              {t("accounts.add")}
            </Button>
          </div>
        </div>
        <AddAccountForm isOpen={showAddAccount} onDone={() => setShowAddAccount(false)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="flex shrink-0 flex-col gap-4 xl:w-60">
          {selectedAccountId !== null ? (
            <Button
              type="button"
              fullWidth
              icon={<Icon.Plus size={14} />}
              onClick={() => setComposeState({ accountId: selectedAccountId })}
            >
              {t("compose.new")}
            </Button>
          ) : null}
          <AccountList
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onSelect={handleSelectAccount}
            onAddAccount={() => setShowAddAccount(true)}
          />
          {selectedAccountId !== null ? (
            <div>
              <h3 className="mb-2 text-xs font-semibold text-txt-3">{t("folders.title")}</h3>
              <FolderList folders={folders} selectedFolderId={selectedFolderId} onSelect={handleSelectFolder} />
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-ink-300 xl:flex-row">
          <div className="min-w-0 shrink-0 border-border p-4 xl:w-96 xl:border-r">
            {selectedAccountId !== null && selectedFolderId !== null ? (
              <MessageList
                messages={messages}
                total={total}
                page={page}
                pageSize={PAGE_SIZE}
                isLoading={isLoadingMessages}
                isSyncing={isSyncing}
                selectedUid={selectedUid}
                selectedUids={selectedUids}
                onSelect={setSelectedUid}
                onToggleSelect={handleToggleSelect}
                onToggleSelectAll={handleToggleSelectAll}
                onPageChange={setPage}
                onSync={handleSync}
                onBulkDelete={() => setConfirmBulkDelete(true)}
                isBulkDeleting={isBulkDeleting}
              />
            ) : (
              <p className="text-sm text-txt-3">{t("folders.selectPrompt")}</p>
            )}
          </div>

          <div className="min-w-0 flex-1 p-5">
            {selectedAccountId !== null && selectedFolderId !== null ? (
              <MessageDetail
                accountId={selectedAccountId}
                folderId={selectedFolderId}
                message={selectedMessage}
                onDeleted={() => setSelectedUid(null)}
                onReply={handleReply}
              />
            ) : null}
          </div>
        </div>
      </div>

      <AddAccountForm isOpen={showAddAccount} onDone={() => setShowAddAccount(false)} />
      <ComposeModal state={composeState} onClose={() => setComposeState(null)} />

      <ConfirmDialog
        open={confirmBulkDelete}
        title={t("messages.bulkDeleteForeverTitle")}
        description={t("messages.bulkDeleteForeverDescription", { count: selectedUids.size })}
        confirmLabel={t("messages.bulkDeleteForever")}
        cancelLabel={t("addAccount.cancel")}
        loading={isBulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setConfirmBulkDelete(false)}
        icon={<Icon.Trash size={20} />}
        danger
      />
    </div>
  );
}
