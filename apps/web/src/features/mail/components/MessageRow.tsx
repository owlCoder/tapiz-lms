import { useTranslation } from "react-i18next";
import { Checkbox, FileText } from "@tapizlabs/ui";
import type { MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { dateLocale, formatTime } from "../../../utils/date";

interface MessageRowProps {
  message: MailboxMessageDto;
  active: boolean;
  checked: boolean;
  onOpen: () => void;
  onToggle: () => void;
}

/** Time for today's mail, day and month for older. */
function shortDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? formatTime(value)
    : date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
}

export function MessageRow({ message, active, checked, onOpen, onToggle }: MessageRowProps) {
  const { t } = useTranslation("mail");
  const unread = !message.flags.includes("\\Seen");
  const sender = message.fromName || message.fromAddress;
  const subject = message.subject || t("messages.noSubject");

  return (
    <li className={`flex border-t border-(--tapiz-card-border) [contain-intrinsic-size:auto_80px] [content-visibility:auto] ${active || checked ? "bg-ink-300" : "hover:bg-ink-300/60"}`}>
      <label className="flex shrink-0 cursor-pointer items-start py-3.5 pl-4 pr-2">
        <Checkbox checked={checked} onChange={onToggle} size="md" aria-label={t("messages.select", { subject })} />
      </label>
      <button type="button" onClick={onOpen} aria-current={active ? "true" : undefined} className="min-w-0 flex-1 py-3 pl-1 pr-4 text-left">
        <span className="flex items-center gap-2">
          {unread && <span className="size-2 shrink-0 rounded-full bg-(--tapiz-selected)" aria-label={t("messages.unread")} role="img" />}
          <span className={`min-w-0 flex-1 truncate text-sm ${unread ? "font-bold text-txt-1" : "text-txt-2"}`}>{sender}</span>
          {message.hasAttachments && <FileText size={13} className="shrink-0 text-txt-3" />}
          <span className="shrink-0 font-mono text-xs text-txt-3">{shortDate(message.messageDate)}</span>
        </span>
        <span className={`block truncate text-sm ${unread ? "font-semibold text-txt-1" : "text-txt-2"}`}>{subject}</span>
        {message.snippet && <span className="block truncate text-xs text-txt-3">{message.snippet.trim()}</span>}
      </button>
    </li>
  );
}
