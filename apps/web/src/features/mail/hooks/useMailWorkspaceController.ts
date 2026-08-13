import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { MailboxMessageBodyDto, MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { quotePlainText, stripHtml } from "../utils/quoteText";
import { useDeleteMailMessages, useMailAccounts, useMailFolders, useMailMessages, useSyncMailFolder } from "./useMailbox";

export const MAIL_PAGE_SIZE = 10;
const AUTO_SYNC_INTERVAL_MS = 60_000;

export function useMailWorkspaceController() {
  const { t } = useTranslation("mail");
  const { data: accounts = [], isLoading: isLoadingAccounts } = useMailAccounts();
  const [explicitAccountId, setExplicitAccountId] = useState<number | null>(null);
  const [explicitFolderId, setExplicitFolderId] = useState<number | null>(null);
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [selectedUids, setSelectedUids] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [composeState, setComposeState] = useState<{ accountId: number; to?: string; subject?: string; inReplyTo?: string; body?: string } | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const selectedAccountId = explicitAccountId ?? accounts[0]?.id ?? null;
  const { data: folders = [] } = useMailFolders(selectedAccountId);
  const selectedFolderId = explicitFolderId ?? folders[0]?.id ?? null;
  const { data: messagesResult, isLoading: isLoadingMessages } = useMailMessages(selectedAccountId, selectedFolderId, page, MAIL_PAGE_SIZE);
  const { mutate: syncFolder, isPending: isSyncing } = useSyncMailFolder();
  const { mutate: deleteMessages, isPending: isBulkDeleting } = useDeleteMailMessages();

  useEffect(() => {
    if (selectedAccountId === null || selectedFolderId === null) return;
    syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId });
    const interval = setInterval(() => syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId }), AUTO_SYNC_INTERVAL_MS);
    return () => clearInterval(interval);
    // The selected account/folder identify the heartbeat; mutation identity is stable in the query layer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, selectedFolderId]);

  const messages = messagesResult?.messages ?? [];
  const selectedMessage = messages.find((message) => message.uid === selectedUid) ?? null;
  const resetMessageSelection = () => { setSelectedUid(null); setSelectedUids(new Set()); setPage(1); };
  const handleSelectAccount = (accountId: number) => { setExplicitAccountId(accountId); setExplicitFolderId(null); resetMessageSelection(); };
  const handleSelectFolder = (folderId: number) => { setExplicitFolderId(folderId); resetMessageSelection(); };
  const handleSync = () => { if (selectedAccountId !== null && selectedFolderId !== null) syncFolder({ accountId: selectedAccountId, folderId: selectedFolderId }); };
  const handleToggleSelect = (uid: number) => setSelectedUids((previous) => { const next = new Set(previous); if (next.has(uid)) next.delete(uid); else next.add(uid); return next; });
  const handleToggleSelectAll = () => setSelectedUids((previous) => messages.length > 0 && messages.every((message) => previous.has(message.uid)) ? new Set() : new Set(messages.map((message) => message.uid)));
  const handleConfirmBulkDelete = () => {
    if (selectedAccountId === null || selectedFolderId === null) return;
    deleteMessages({ accountId: selectedAccountId, folderId: selectedFolderId, uids: Array.from(selectedUids), permanent: true }, {
      onSuccess: () => { if (selectedUid !== null && selectedUids.has(selectedUid)) setSelectedUid(null); setSelectedUids(new Set()); setConfirmBulkDelete(false); },
    });
  };
  const handleReply = (message: MailboxMessageDto, body: MailboxMessageBodyDto | undefined, mode: "reply" | "forward") => {
    if (selectedAccountId === null) return;
    const sender = message.fromName || message.fromAddress;
    const when = message.messageDate ? new Date(message.messageDate).toLocaleString() : "";
    const originalText = body?.text || (body?.html ? stripHtml(body.html) : "") || message.snippet || "";
    setComposeState({ accountId: selectedAccountId, to: mode === "reply" ? message.fromAddress : "", subject: mode === "reply" ? (message.subject?.startsWith("Re:") ? message.subject : `Re: ${message.subject ?? ""}`) : (message.subject?.startsWith("Fwd:") ? message.subject : `Fwd: ${message.subject ?? ""}`), inReplyTo: mode === "reply" ? String(message.uid) : undefined, body: `\n\n${when ? `${when}, ` : ""}${sender} ${t("compose.wrote")}:\n${quotePlainText(originalText)}` });
  };

  return { accounts, isLoadingAccounts, folders, messages, total: messagesResult?.total ?? 0, isLoadingMessages, selectedAccountId, selectedFolderId, selectedUid, setSelectedUid, selectedUids, page, setPage, showAddAccount, setShowAddAccount, composeState, setComposeState, confirmBulkDelete, setConfirmBulkDelete, isSyncing, isBulkDeleting, selectedMessage, handleSelectAccount, handleSelectFolder, handleSync, handleToggleSelect, handleToggleSelectAll, handleConfirmBulkDelete, handleReply };
}
