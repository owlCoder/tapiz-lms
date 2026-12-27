import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileText, RefreshCw } from "@tapizlabs/ui";
import { mailboxService, type MailboxMessageBodyDto } from "@tapizlabs/sdk/mailbox";

interface MessageAttachmentsProps {
  accountId: number;
  folderId: number;
  uid: number;
  attachments: NonNullable<MailboxMessageBodyDto["attachments"]>;
}

export function MessageAttachments({ accountId, folderId, uid, attachments }: MessageAttachmentsProps) {
  const { t } = useTranslation("mail");
  const [downloading, setDownloading] = useState<number | null>(null);

  const download = async (index: number, filename: string) => {
    setDownloading(index);
    try {
      await mailboxService.downloadAttachment(accountId, folderId, uid, index, filename);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <section aria-label={t("detail.attachments")}>
      <ul>
        {attachments.map((attachment) => (
          <li key={attachment.index} className="border-t border-(--tapiz-card-border)">
            <button
              type="button"
              disabled={downloading === attachment.index}
              onClick={() => void download(attachment.index, attachment.filename)}
              className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-ink-300/60 disabled:cursor-wait disabled:opacity-60"
            >
              <FileText size={16} className="shrink-0 text-txt-3" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{attachment.filename}</span>
              <span className="shrink-0 font-mono text-xs text-txt-3">{Math.ceil(attachment.size / 1024)} KB</span>
              {downloading === attachment.index ? <RefreshCw size={16} className="shrink-0 animate-spin" /> : <Download size={16} className="shrink-0 text-txt-3" />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
