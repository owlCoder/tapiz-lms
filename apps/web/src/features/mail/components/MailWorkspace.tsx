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

/** Mailbox layout and modal composition; state transitions live in useMailWorkspaceController. */
export function MailWorkspace() {
  const { t } = useTranslation("mail");
  const workspace = useMailWorkspaceController();

  if (!workspace.isLoadingAccounts && workspace.accounts.length === 0) {
    return <div className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
      <div aria-hidden="true" className="absolute -left-24 -top-28 z-0 h-80 w-80 rounded-full bg-primary-300/8 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300"><Icon.Mail className="absolute -bottom-14 -left-12 h-44 w-44 -rotate-12 opacity-[0.07]" /><Icon.Mail className="absolute -right-12 -top-12 h-40 w-40 rotate-12 opacity-[0.08]" /><Icon.Mail className="absolute bottom-12 left-[58%] h-20 w-20 rotate-6 opacity-[0.04]" /></div>
      <div className="relative z-10 grid min-h-105 lg:grid-cols-[minmax(0,1fr)_340px]"><div className="flex flex-col items-center justify-center px-6 py-12 text-center sm:px-10"><span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm"><Icon.Mail size={27} /></span><p className="text-lg font-semibold text-txt-1">{t("empty.title")}</p><p className="mt-2 max-w-lg text-sm leading-relaxed text-txt-3">{t("empty.description")}</p><Button className="mt-6" type="button" icon={<Icon.Plus size={14} />} onClick={() => workspace.setShowAddAccount(true)}>{t("accounts.add")}</Button></div><div className="flex flex-col justify-center gap-3 border-t border-border/50 bg-ink-300/35 p-5 sm:p-6 lg:border-l lg:border-t-0">{["Gmail", "Outlook", "IMAP"].map((provider, index) => <div key={provider} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 p-3.5 shadow-sm"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/8 text-primary-300">{index === 0 ? <Icon.Mail size={17} /> : index === 1 ? <Icon.ExternalLink size={17} /> : <Icon.Layers size={17} />}</span><span className="text-sm font-semibold text-txt-2">{provider}</span><Icon.ChevronRight size={14} className="ml-auto text-txt-4" /></div>)}</div></div>
      <AddAccountForm isOpen={workspace.showAddAccount} onDone={() => workspace.setShowAddAccount(false)} />
    </div>;
  }

  return <div className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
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
