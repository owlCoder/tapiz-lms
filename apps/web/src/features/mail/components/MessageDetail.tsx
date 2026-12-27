import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Avatar, Button, ConfirmDialog, EmptyState, Mail, Panel, RotateCcw, Trash } from "@tapizlabs/ui";
import type { MailboxMessageBodyDto, MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { dateLocale } from "../../../utils/date";
import { useDeleteMailMessage, useMailMessageBody, useSetMailFlags } from "../hooks/useMailbox";
import { linkifyPlainText, sanitizeMailHtml } from "../utils/renderMailBody";
import { MessageAttachments } from "./MessageAttachments";

interface MessageDetailProps {
  accountId: number;
  folderId: number;
  message: MailboxMessageDto | null;
  onClose: () => void;
  onReply: (message: MailboxMessageDto, body: MailboxMessageBodyDto | undefined, mode: "reply" | "forward") => void;
  className?: string;
}

export function MessageDetail({ accountId, folderId, message, onClose, onReply, className = "" }: MessageDetailProps) {
  const { t } = useTranslation("mail");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const uid = message?.uid ?? null;

  const { data: body, isLoading } = useMailMessageBody(accountId, folderId, uid);
  const { mutate: setFlags } = useSetMailFlags();
  const { mutate: deleteMessage, isPending: isDeleting } = useDeleteMailMessage();

  // Mark-as-read on open: fire once per opened message, only when it's still unread.
  // On a phone the message replaces the list, so start reading it from the top.
  useEffect(() => {
    if (!message || !uid) return;
    if (window.matchMedia("(max-width: 1023px)").matches) topRef.current?.scrollIntoView({ block: "start" });
    if (message.flags.includes("\\Seen")) return;
    setFlags({ accountId, folderId, uid, flags: { seen: true } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // Always permanent: many IMAP providers expose no Trash folder to move a message into.
  const remove = (target: number) => {
    deleteMessage({ accountId, folderId, uid: target, permanent: true }, {
      onSuccess: () => {
        setConfirmDelete(false);
        onClose();
      },
    });
  };

  return (
    <div ref={topRef} className={`min-w-0 scroll-mt-20 ${className}`}>
      <Panel
        title={t("detail.title")}
        icon={<Mail size={16} />}
        action={message ? <Button type="button" size="sm" variant="ghost" className="lg:hidden" icon={<ArrowLeft size={14} />} onClick={onClose}>{t("detail.back")}</Button> : undefined}
      >
        {!message ? (
          <EmptyState size="compact" surface={false} icon={<Mail size={20} />} title={t("detail.emptyTitle")} description={t("detail.emptyDescription")} />
        ) : (
          <>
            <div className="border-t border-(--tapiz-card-border) p-4">
              <h2 className="break-words text-lg font-bold text-txt-1">{message.subject || t("messages.noSubject")}</h2>
              <div className="mt-3 flex items-start gap-3">
                <Avatar name={message.fromName || message.fromAddress} />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-semibold text-txt-1">{message.fromName || message.fromAddress}</p>
                  {message.fromName && <p className="truncate text-txt-3">{message.fromAddress}</p>}
                  {message.messageDate && <p className="text-xs text-txt-3">{new Date(message.messageDate).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" })}</p>}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="primary" icon={<RotateCcw size={14} />} onClick={() => onReply(message, body, "reply")}>{t("detail.reply")}</Button>
                <Button type="button" size="sm" variant="secondary" icon={<ArrowRight size={14} />} onClick={() => onReply(message, body, "forward")}>{t("detail.forward")}</Button>
                <Button type="button" size="sm" variant="ghost" icon={<Trash size={14} />} onClick={() => setConfirmDelete(true)}>{t("detail.delete")}</Button>
              </div>
            </div>

            <div className="overflow-x-auto border-t border-(--tapiz-card-border) p-4">
              {isLoading ? (
                <PageLoadingState />
              ) : body?.html ? (
                <div className="mail-body-preview max-w-none break-words text-sm text-txt-2" dangerouslySetInnerHTML={{ __html: sanitizeMailHtml(body.html) }} />
              ) : (
                <p className="mail-body-preview whitespace-pre-wrap break-words text-sm text-txt-2" dangerouslySetInnerHTML={{ __html: linkifyPlainText(body?.text ?? "") }} />
              )}
            </div>

            {body?.attachments && body.attachments.length > 0 && (
              <MessageAttachments accountId={accountId} folderId={folderId} uid={message.uid} attachments={body.attachments} />
            )}
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={confirmDelete}
        title={t("detail.deleteForeverTitle")}
        description={t("detail.deleteForeverDescription")}
        confirmLabel={t("detail.deleteForever")}
        cancelLabel={t("addAccount.cancel")}
        loading={isDeleting}
        onConfirm={() => { if (message) remove(message.uid); }}
        onCancel={() => setConfirmDelete(false)}
        icon={<Trash size={20} />}
        danger
      />
    </div>
  );
}
