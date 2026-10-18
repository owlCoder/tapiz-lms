import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Button, Checkbox, EmptyState } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { Pagination } from "../../../shared/components/shared/Pagination";

interface MessageListProps {
  messages: MailboxMessageDto[];
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  isSyncing: boolean;
  selectedUid: number | null;
  selectedUids: Set<number>;
  onSelect: (uid: number) => void;
  onToggleSelect: (uid: number) => void;
  onToggleSelectAll: () => void;
  onPageChange: (page: number) => void;
  onSync: () => void;
  onBulkDelete: () => void;
  isBulkDeleting: boolean;
}

function isUnread(message: MailboxMessageDto): boolean {
  return !message.flags.includes("\\Seen");
}

function formatMessageDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

const SNIPPET_MAX_LENGTH = 46;

function shortSnippet(snippet: string | null): string | null {
  if (!snippet) return null;
  const trimmed = snippet.trim();
  if (trimmed.length <= SNIPPET_MAX_LENGTH) return trimmed;
  return `${trimmed.slice(0, SNIPPET_MAX_LENGTH).trimEnd()}…`;
}

export function MessageList({
  messages, total, page, pageSize, isLoading, isSyncing, selectedUid, selectedUids,
  onSelect, onToggleSelect, onToggleSelectAll, onPageChange, onSync, onBulkDelete, isBulkDeleting,
}: MessageListProps) {
  const { t } = useTranslation("mail");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasSelection = selectedUids.size > 0;
  const allSelected = messages.length > 0 && messages.every((m) => selectedUids.has(m.uid));

  return (
    <div className="flex flex-col gap-3">
      {hasSelection ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2 shadow-sm">
          <label className="flex shrink-0 cursor-pointer items-center gap-2">
            <Checkbox checked={allSelected} onChange={onToggleSelectAll} size="md" />
            <span className="text-xs font-medium text-txt-1">{t("messages.selectedCount", { count: selectedUids.size })}</span>
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline-danger"
              icon={<Icon.Trash size={14} />}
              loading={isBulkDeleting}
              onClick={onBulkDelete}
            >
              {t("messages.bulkDelete")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-txt-4">{t("messages.title")}</h3>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            icon={<Icon.RefreshCw size={14} className={isSyncing ? "animate-spin" : undefined} />}
            loading={isSyncing}
            onClick={onSync}
          >
            {t("messages.sync")}
          </Button>
        </div>
      )}

      {isLoading || (isSyncing && messages.length === 0) ? (
        <PageLoadingState />
      ) : messages.length === 0 ? (
        <EmptyState glyph="messages" title={t("messages.emptyTitle")} description={t("messages.emptyDescription")} icon={<Icon.Mail size={24} />} />
      ) : (
        <ul className={`flex flex-col gap-2 transition-opacity ${isSyncing ? "opacity-50" : ""}`}>
          {messages.map((message) => {
            const unread = isUnread(message);
            const checked = selectedUids.has(message.uid);
            const snippet = shortSnippet(message.snippet);
            return (
              <li key={message.uid} className={`group/row relative flex items-stretch gap-2 rounded-xl border shadow-sm transition-[border-color,background-color,box-shadow] [contain-intrinsic-size:auto_78px] [content-visibility:auto] ${
                selectedUid === message.uid
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) shadow-md"
                  : "border-border/55 bg-ink-100/70 hover:border-border-hi hover:bg-ink-300/55"
              }`}
              >
                <div className="relative flex w-9 shrink-0 items-center justify-center">
                  <label
                    className={`flex cursor-pointer items-center justify-center transition-opacity ${
                      checked || hasSelection ? "opacity-100" : "opacity-0 group-hover/row:opacity-100"
                    }`}
                  >
                    <Checkbox checked={checked} onChange={() => onToggleSelect(message.uid)} size="md" />
                  </label>
                  {unread && !hasSelection ? (
                    <span className="pointer-events-none absolute size-1.5 rounded-full bg-primary-300 transition-opacity group-hover/row:opacity-0" />
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onSelect(message.uid)}
                  className="relative flex min-w-0 flex-1 flex-col items-start gap-0.5 py-2 pr-3 text-left"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className={`truncate text-sm ${unread ? "font-semibold text-txt-1" : "text-txt-2"}`}>
                      {message.fromName || message.fromAddress}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-txt-4">
                      {message.hasAttachments ? <Icon.FileText size={12} /> : null}
                      {formatMessageDate(message.messageDate)}
                    </span>
                  </div>
                  <span className={`w-full truncate text-sm ${unread ? "text-txt-1" : "text-txt-3"}`}>
                    {message.subject || t("messages.noSubject")}
                  </span>
                  {snippet ? (
                    <span className="truncate text-xs text-txt-4">{snippet}</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
      ) : null}
    </div>
  );
}
