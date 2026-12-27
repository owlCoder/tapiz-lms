import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, Checkbox, EmptyState, Mail, Panel, RefreshCw, Trash } from "@tapizlabs/ui";
import type { MailboxMessageDto } from "@tapizlabs/sdk/mailbox";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SelectionBar } from "../../../shared/components/ui/SelectionBar";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { MessageRow } from "./MessageRow";

interface MessageListProps {
  title: string;
  icon: ReactNode;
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
  className?: string;
}

export function MessageList({
  title, icon, messages, total, page, pageSize, isLoading, isSyncing, selectedUid, selectedUids,
  onSelect, onToggleSelect, onToggleSelectAll, onPageChange, onSync, onBulkDelete, isBulkDeleting, className = "",
}: MessageListProps) {
  const { t } = useTranslation("mail");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const allSelected = messages.length > 0 && messages.every((message) => selectedUids.has(message.uid));

  return (
    <Panel
      title={title}
      icon={icon}
      count={total}
      className={className}
      action={
        <Button type="button" size="sm" variant="ghost" icon={<RefreshCw size={14} className={isSyncing ? "animate-spin" : undefined} />} disabled={isSyncing} onClick={onSync}>
          {t("messages.sync")}
        </Button>
      }
    >
      {selectedUids.size > 0 && (
        <SelectionBar label={t("messages.selectedCount", { count: selectedUids.size })}>
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={allSelected} onChange={onToggleSelectAll} size="md" />
            {t("messages.selectAll")}
          </label>
          <Button type="button" size="sm" variant="secondary" icon={<Trash size={14} />} loading={isBulkDeleting} onClick={onBulkDelete}>
            {t("messages.bulkDelete")}
          </Button>
        </SelectionBar>
      )}

      {isLoading || (isSyncing && messages.length === 0) ? (
        <div className="border-t border-(--tapiz-card-border) p-4"><PageLoadingState /></div>
      ) : messages.length === 0 ? (
        <EmptyState size="compact" surface={false} icon={<Mail size={20} />} title={t("messages.emptyTitle")} description={t("messages.emptyDescription")} />
      ) : (
        <ul>
          {messages.map((message) => (
            <MessageRow
              key={message.uid}
              message={message}
              active={selectedUid === message.uid}
              checked={selectedUids.has(message.uid)}
              onOpen={() => onSelect(message.uid)}
              onToggle={() => onToggleSelect(message.uid)}
            />
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="border-t border-(--tapiz-card-border) px-4 py-3">
          <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
        </div>
      )}
    </Panel>
  );
}
