import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  mailboxService,
  type CreateMailboxAccountPayload,
  type MailboxSendPayload,
  type MailboxSetFlagsPayload,
  type MailboxTestConnectionPayload,
} from "@tapizlabs/sdk/mailbox";

export const mailKeys = {
  presets: () => ["mail", "presets"] as const,
  accounts: () => ["mail", "accounts"] as const,
  folders: (accountId: number) => ["mail", "folders", accountId] as const,
  messages: (accountId: number, folderId: number, page: number, pageSize: number) =>
    ["mail", "messages", accountId, folderId, page, pageSize] as const,
  messageBody: (accountId: number, folderId: number, uid: number) =>
    ["mail", "message-body", accountId, folderId, uid] as const,
};

export function useMailPresets() {
  return useQuery({
    queryKey: mailKeys.presets(),
    queryFn: () => mailboxService.getPresets(),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useMailAccounts() {
  return useQuery({
    queryKey: mailKeys.accounts(),
    queryFn: () => mailboxService.listAccounts(),
  });
}

export function useCreateMailAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateMailboxAccountPayload) => mailboxService.createAccount(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: mailKeys.accounts() }),
  });
}

export function useDeleteMailAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (accountId: number) => mailboxService.deleteAccount(accountId),
    onSuccess: () => qc.invalidateQueries({ queryKey: mailKeys.accounts() }),
  });
}

export function useTestMailConnection() {
  return useMutation({
    mutationFn: (payload: MailboxTestConnectionPayload) => mailboxService.testConnection(payload),
  });
}

/** Folders change rarely (only when a mailbox adds/removes a folder), so this is
 *  cached for a long time and never refetched on mount/focus — `useSyncMailFolder`
 *  is the one place that explicitly invalidates it after a sync. */
export function useMailFolders(accountId: number | null) {
  return useQuery({
    queryKey: mailKeys.folders(accountId ?? 0),
    queryFn: () => mailboxService.listFolders(accountId as number),
    enabled: accountId !== null,
    staleTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads from the mailbox service's DB cache (not live IMAP), so it's already fast —
 *  but still cached client-side to avoid a network round trip on every mount/tab-focus/
 *  page-change-back. Only an explicit Sync (`useSyncMailFolder`) invalidates this. */
export function useMailMessages(
  accountId: number | null,
  folderId: number | null,
  page = 1,
  pageSize = 25,
) {
  return useQuery({
    queryKey: mailKeys.messages(accountId ?? 0, folderId ?? 0, page, pageSize),
    queryFn: () => mailboxService.listMessages(accountId as number, folderId as number, page, pageSize),
    enabled: accountId !== null && folderId !== null,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useSyncMailFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ accountId, folderId }: { accountId: number; folderId: number }) =>
      mailboxService.sync(accountId, folderId),
    onSuccess: (_result, { accountId, folderId }) => {
      qc.invalidateQueries({ queryKey: ["mail", "messages", accountId, folderId] });
      qc.invalidateQueries({ queryKey: mailKeys.folders(accountId) });
    },
  });
}

export function useMailMessageBody(accountId: number | null, folderId: number | null, uid: number | null) {
  return useQuery({
    queryKey: mailKeys.messageBody(accountId ?? 0, folderId ?? 0, uid ?? 0),
    queryFn: () => mailboxService.getMessageBody(accountId as number, folderId as number, uid as number),
    enabled: accountId !== null && folderId !== null && uid !== null,
  });
}

export function useSetMailFlags() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      accountId, folderId, uid, flags,
    }: { accountId: number; folderId: number; uid: number; flags: MailboxSetFlagsPayload }) =>
      mailboxService.setFlags(accountId, folderId, uid, flags),
    onSuccess: (_result, { accountId, folderId }) => {
      qc.invalidateQueries({ queryKey: ["mail", "messages", accountId, folderId] });
    },
  });
}

export function useDeleteMailMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      accountId, folderId, uid, permanent,
    }: { accountId: number; folderId: number; uid: number; permanent?: boolean }) =>
      mailboxService.deleteMessage(accountId, folderId, uid, permanent),
    onSuccess: (_result, { accountId, folderId }) => {
      qc.invalidateQueries({ queryKey: ["mail", "messages", accountId, folderId] });
    },
  });
}

/** Deletes multiple messages in parallel — the mailbox service has no bulk endpoint,
 *  a handful of per-message IMAP calls is simpler than adding one. */
export function useDeleteMailMessages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      accountId, folderId, uids, permanent,
    }: { accountId: number; folderId: number; uids: number[]; permanent?: boolean }) =>
      Promise.all(uids.map((uid) => mailboxService.deleteMessage(accountId, folderId, uid, permanent))),
    onSuccess: (_result, { accountId, folderId }) => {
      qc.invalidateQueries({ queryKey: ["mail", "messages", accountId, folderId] });
    },
  });
}

export function useSendMail() {
  return useMutation({
    mutationFn: (payload: MailboxSendPayload) => mailboxService.send(payload),
  });
}
