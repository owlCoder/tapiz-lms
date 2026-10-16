import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMailWorkspaceController, MAIL_PAGE_SIZE } from "../hooks/useMailWorkspaceController";
import { AccountList } from "./AccountList";
import { FolderList } from "./FolderList";
import { MessageList } from "./MessageList";
import { MessageDetail } from "./MessageDetail";
import { AddAccountForm } from "./AddAccountForm";
import { ComposeModal } from "./ComposeModal";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { ThemedSplitEmptyState } from "../../../shared/components/ui/ThemedSplitEmptyState";

const MAIL_PROVIDERS = [
  { name: "Gmail", icon: <Icon.Mail size={17} /> },
  { name: "Outlook", icon: <Icon.ExternalLink size={17} /> },
  { name: "IMAP", icon: <Icon.Layers size={17} /> },
] as const;

/** Mailbox layout and modal composition; state transitions live in useMailWorkspaceController. */
export function MailWorkspace() {
  const { t } = useTranslation("mail");
  const workspace = useMailWorkspaceController();

  if (!workspace.isLoadingAccounts && workspace.accounts.length === 0) {
    return <>
      <ThemedSplitEmptyState
        icon={<Icon.Mail size={22} />}
        glyph="messages"
        title={t("empty.title")}
        description={t("empty.description")}
        action={<Button type="button" icon={<Icon.Plus size={14} />} onClick={() => workspace.setShowAddAccount(true)}>{t("accounts.add")}</Button>}
        aside={<div className="flex flex-col gap-3">
          {MAIL_PROVIDERS.map(({ name, icon }) => (
            <button
              key={name}
              type="button"
              onClick={() => workspace.setShowAddAccount(true)}
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-ink-200 p-3.5 text-left transition-colors hover:border-primary-300/40 hover:bg-ink-300/50"
            >
              <span className="tapiz-icon-tile flex size-10 shrink-0 items-center justify-center rounded-xl">{icon}</span>
              <span className="text-sm font-semibold text-txt-1">{name}</span>
              <Icon.ChevronRight size={14} className="ml-auto text-txt-4" />
            </button>
          ))}
        </div>}
      />
      <AddAccountForm isOpen={workspace.showAddAccount} onDone={() => workspace.setShowAddAccount(false)} />
    </>;
  }

  return <div className="tapiz-card overflow-hidden">
    <div className="grid min-h-155 lg:grid-cols-[240px_360px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 border-b border-border/50 bg-ink-300/35 p-3 sm:p-4 lg:border-b-0 lg:border-r">{workspace.selectedAccountId !== null ? <Button type="button" fullWidth icon={<Icon.Plus size={14} />} onClick={() => workspace.setComposeState({ accountId: workspace.selectedAccountId! })}>{t("compose.new")}</Button> : null}<AccountList accounts={workspace.accounts} selectedAccountId={workspace.selectedAccountId} onSelect={workspace.handleSelectAccount} onAddAccount={() => workspace.setShowAddAccount(true)} />{workspace.selectedAccountId !== null ? <div className="rounded-2xl border border-border/50 bg-ink-200/55 p-2"><h3 className="mb-1 px-2 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-txt-4">{t("folders.title")}</h3><FolderList folders={workspace.folders} selectedFolderId={workspace.selectedFolderId} onSelect={workspace.handleSelectFolder} /></div> : null}</aside>
      <section className="min-w-0 border-b border-border/50 bg-ink-200 p-3 lg:max-h-[72vh] lg:border-b-0 lg:border-r lg:overflow-y-auto">{workspace.selectedAccountId !== null && workspace.selectedFolderId !== null ? <MessageList messages={workspace.messages} total={workspace.total} page={workspace.page} pageSize={MAIL_PAGE_SIZE} isLoading={workspace.isLoadingMessages} isSyncing={workspace.isSyncing} selectedUid={workspace.selectedUid} selectedUids={workspace.selectedUids} onSelect={workspace.setSelectedUid} onToggleSelect={workspace.handleToggleSelect} onToggleSelectAll={workspace.handleToggleSelectAll} onPageChange={workspace.setPage} onSync={workspace.handleSync} onBulkDelete={() => workspace.setConfirmBulkDelete(true)} isBulkDeleting={workspace.isBulkDeleting} /> : <TableEmptyState size="compact" glyph="messages" message={t("folders.selectPrompt")} />}</section>
      <section className="min-w-0 bg-ink-100/25 p-4 sm:p-5 lg:max-h-[72vh] lg:overflow-y-auto">{workspace.selectedAccountId !== null && workspace.selectedFolderId !== null ? <MessageDetail accountId={workspace.selectedAccountId} folderId={workspace.selectedFolderId} message={workspace.selectedMessage} onDeleted={() => workspace.setSelectedUid(null)} onReply={workspace.handleReply} /> : null}</section>
    </div>
    <AddAccountForm isOpen={workspace.showAddAccount} onDone={() => workspace.setShowAddAccount(false)} />
    <ComposeModal state={workspace.composeState} onClose={() => workspace.setComposeState(null)} />
    <ConfirmDialog open={workspace.confirmBulkDelete} title={t("messages.bulkDeleteForeverTitle")} description={t("messages.bulkDeleteForeverDescription", { count: workspace.selectedUids.size })} confirmLabel={t("messages.bulkDeleteForever")} cancelLabel={t("addAccount.cancel")} loading={workspace.isBulkDeleting} onConfirm={workspace.handleConfirmBulkDelete} onCancel={() => workspace.setConfirmBulkDelete(false)} icon={<Icon.Trash size={20} />} danger />
  </div>;
}
