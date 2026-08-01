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
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

const PAGE_SIZE = 10;
// Mailbox messages are served from the mailbox service's DB cache (see useMailMessages),
// which only refreshes when a Sync runs - so the inbox needs its own auto-sync heartbeat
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

  // Auto-sync on open and periodically thereafter - the message list is served from a DB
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
    // Always permanent - see MessageDetail's handleConfirmDelete for why.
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
      <div className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
        <div aria-hidden="true" className="absolute -left-24 -top-28 z-0 h-80 w-80 rounded-full bg-primary-300/8 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <Icon.Mail className="absolute -bottom-14 -left-12 h-44 w-44 -rotate-12 opacity-[0.07]" />
          <Icon.Mail className="absolute -right-12 -top-12 h-40 w-40 rotate-12 opacity-[0.08]" />
          <Icon.Mail className="absolute bottom-12 left-[58%] h-20 w-20 rotate-6 opacity-[0.04]" />
        </div>
        <div className="relative z-10 grid min-h-105 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center sm:px-10">
            <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
              <Icon.Mail size={27} />
            </span>
            <p className="text-lg font-semibold text-txt-1">{t("empty.title")}</p>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-txt-3">{t("empty.description")}</p>
            <Button className="mt-6" type="button" icon={<Icon.Plus size={14} />} onClick={() => setShowAddAccount(true)}>
              {t("accounts.add")}
            </Button>
          </div>

          <div className="flex flex-col justify-center gap-3 border-t border-border/50 bg-ink-300/35 p-5 sm:p-6 lg:border-l lg:border-t-0">
            {["Gmail", "Outlook", "IMAP"].map((provider, index) => (
              <div key={provider} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 p-3.5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/8 text-primary-300">
                  {index === 0 ? <Icon.Mail size={17} /> : index === 1 ? <Icon.ExternalLink size={17} /> : <Icon.Layers size={17} />}
                </span>
                <span className="text-sm font-semibold text-txt-2">{provider}</span>
                <Icon.ChevronRight size={14} className="ml-auto text-txt-4" />
              </div>
            ))}
          </div>
        </div>
        <AddAccountForm isOpen={showAddAccount} onDone={() => setShowAddAccount(false)} />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div className="grid min-h-155 lg:grid-cols-[240px_360px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-4 border-b border-border/50 bg-ink-300/35 p-3 sm:p-4 lg:border-b-0 lg:border-r">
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
            <div className="rounded-2xl border border-border/50 bg-ink-200/55 p-2">
              <h3 className="mb-1 px-2 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-txt-4">{t("folders.title")}</h3>
              <FolderList folders={folders} selectedFolderId={selectedFolderId} onSelect={handleSelectFolder} />
            </div>
          ) : null}
        </aside>

        <section className="min-w-0 border-b border-border/50 bg-ink-200 p-3 lg:max-h-[72vh] lg:border-b-0 lg:border-r lg:overflow-y-auto">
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
            <TableEmptyState size="compact" glyph="messages" message={t("folders.selectPrompt")} />
          )}
        </section>

        <section className="min-w-0 bg-ink-100/25 p-4 sm:p-5 lg:max-h-[72vh] lg:overflow-y-auto">
          {selectedAccountId !== null && selectedFolderId !== null ? (
              <MessageDetail
                accountId={selectedAccountId}
                folderId={selectedFolderId}
                message={selectedMessage}
                onDeleted={() => setSelectedUid(null)}
                onReply={handleReply}
              />
          ) : null}
        </section>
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
