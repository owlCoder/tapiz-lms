import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { MailboxMessageBodyDto, MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { mailboxService } from "@tapizlabs/sdk/mailbox";
import {
  useDeleteMailMessage,
  useMailMessageBody,
  useSetMailFlags,
} from "../hooks/useMailbox";
import { linkifyPlainText, sanitizeMailHtml } from "../utils/renderMailBody";

interface MessageDetailProps {
  accountId: number;
  folderId: number;
  message: MailboxMessageDto | null;
  onDeleted: () => void;
  onReply: (message: MailboxMessageDto, body: MailboxMessageBodyDto | undefined, mode: "reply" | "forward") => void;
}

function senderInitial(message: MailboxMessageDto): string {
  const source = message.fromName || message.fromAddress;
  return source.trim().slice(0, 1).toUpperCase();
}

export function MessageDetail({ accountId, folderId, message, onDeleted, onReply }: MessageDetailProps) {
  const { t } = useTranslation("mail");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null);
  const uid = message?.uid ?? null;

  const { data: body, isLoading } = useMailMessageBody(accountId, folderId, uid);
  const { mutate: setFlags } = useSetMailFlags();
  const { mutate: deleteMessage, isPending: isDeleting } = useDeleteMailMessage();

  // Mark-as-read on open: fire once per opened message, only when it's still unread.
  useEffect(() => {
    if (!message || !uid) return;
    if (message.flags.includes("\\Seen")) return;
    setFlags({ accountId, folderId, uid, flags: { seen: true } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  if (!message) {
    return <EmptyState title={t("detail.emptyTitle")} description={t("detail.emptyDescription")} icon={<Icon.Mail size={24} />} />;
  }

  const handleDownloadAttachment = async (attachmentIndex: number, filename: string) => {
    if (!message) return;
    setDownloadingIndex(attachmentIndex);
    try {
      await mailboxService.downloadAttachment(accountId, folderId, message.uid, attachmentIndex, filename);
    } finally {
      setDownloadingIndex(null);
    }
  };

  const handleConfirmDelete = () => {
    // Always permanent: many IMAP providers (e.g. this account's UNS server) expose no
    // Trash folder to move a message into, so a "soft delete" would be misleading here.
    deleteMessage({ accountId, folderId, uid: message.uid, permanent: true }, {
      onSuccess: () => {
        setConfirmDelete(false);
        onDeleted();
      },
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 border-b border-border/50 pb-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-sm font-semibold text-primary-300">
            {senderInitial(message)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-txt-1">{message.subject || t("messages.noSubject")}</h2>
            <p className="truncate text-sm text-txt-2">
              {message.fromName ? `${message.fromName} <${message.fromAddress}>` : message.fromAddress}
            </p>
            {message.messageDate ? (
              <p className="text-xs text-txt-4">{new Date(message.messageDate).toLocaleString()}</p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="secondary" icon={<Icon.RefreshCw size={14} className="rotate-180" />} onClick={() => onReply(message, body, "reply")}>
            {t("detail.reply")}
          </Button>
          <Button type="button" size="sm" variant="secondary" icon={<Icon.ExternalLink size={14} />} onClick={() => onReply(message, body, "forward")}>
            {t("detail.forward")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            icon={<Icon.Trash size={14} />}
            onClick={() => setConfirmDelete(true)}
          >
            {t("detail.delete")}
          </Button>
        </div>
      </div>

      <div className="min-h-64 rounded-2xl border border-border/50 bg-ink-200/70 p-4 shadow-sm sm:p-5">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : body?.html ? (
          <div
            className="mail-body-preview max-w-none text-sm text-txt-2"
            dangerouslySetInnerHTML={{ __html: sanitizeMailHtml(body.html) }}
          />
        ) : (
          <p
            className="mail-body-preview whitespace-pre-wrap text-sm text-txt-2"
            dangerouslySetInnerHTML={{ __html: linkifyPlainText(body?.text ?? "") }}
          />
        )}
      </div>

      {body?.attachments && body.attachments.length > 0 ? (
        <div className="border-t border-border pt-3">
          <h3 className="mb-2 text-xs font-semibold text-txt-3">{t("detail.attachments")}</h3>
          <ul className="flex flex-wrap gap-2">
            {body.attachments.map((attachment) => {
              const isDownloading = downloadingIndex === attachment.index;
              return (
                <li key={attachment.index}>
                  <button
                    type="button"
                    disabled={isDownloading}
                  className="flex items-center gap-2 rounded-xl border border-border/60 bg-ink-200 px-3 py-2 text-sm text-txt-2 shadow-sm transition-colors hover:border-primary-300/40 hover:text-txt-1 disabled:cursor-wait disabled:opacity-70"
                    onClick={() => handleDownloadAttachment(attachment.index, attachment.filename)}
                  >
                    {isDownloading ? (
                      <Icon.RefreshCw size={14} className="animate-spin text-primary-300" />
                    ) : (
                      <Icon.FileText size={14} className="text-primary-300" />
                    )}
                    <span className="max-w-50 truncate">{attachment.filename}</span>
                    <span className="text-xs text-txt-4">({Math.ceil(attachment.size / 1024)} KB)</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title={t("detail.deleteForeverTitle")}
        description={t("detail.deleteForeverDescription")}
        confirmLabel={t("detail.deleteForever")}
        cancelLabel={t("addAccount.cancel")}
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(false)}
        icon={<Icon.Trash size={20} />}
        danger
      />
    </div>
  );
}
