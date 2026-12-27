import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, EmptyState, InfoBanner, Mail, PenLine, Plus, Trash } from "@tapizlabs/ui";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useMailWorkspaceController, MAIL_PAGE_SIZE } from "../hooks/useMailWorkspaceController";
import { FolderIcon } from "./FolderIcon";
import { MailFolders } from "./MailFolders";
import { MailAccountMenu } from "./MailAccountMenu";
import { MessageList } from "./MessageList";
import { MessageDetail } from "./MessageDetail";
import { AddAccountForm } from "./AddAccountForm";
import { ComposeModal } from "./ComposeModal";

/** Mailbox layout and modal composition; state transitions live in useMailWorkspaceController. */
export function MailWorkspace() {
  const { t } = useTranslation("mail");
  const workspace = useMailWorkspaceController();
  const { accounts, folders, selectedAccountId, selectedFolderId, selectedMessage } = workspace;
  const account = accounts.find((item) => item.id === selectedAccountId);
  const folder = folders.find((item) => item.id === selectedFolderId);
  // Below the two-column width the open message replaces the list.
  const reading = selectedMessage !== null;

  return (
    <div className="w-full space-y-4">
      <ScreenTitle title={t("page.title")} subtitle={account?.email}>
        {account && (
          <>
            <Button type="button" variant="primary" icon={<PenLine size={15} />} onClick={() => workspace.setComposeState({ accountId: account.id })}>{t("compose.new")}</Button>
            <MailAccountMenu accounts={accounts} selectedAccountId={selectedAccountId} onSelect={workspace.handleSelectAccount} onAdd={() => workspace.setShowAddAccount(true)} />
          </>
        )}
      </ScreenTitle>

      {workspace.isLoadingAccounts ? (
        <PageLoadingState />
      ) : !account ? (
        <EmptyState
          icon={<Mail size={22} />}
          title={t("empty.title")}
          description={t("empty.description")}
          action={<Button type="button" icon={<Plus size={14} />} onClick={() => workspace.setShowAddAccount(true)}>{t("accounts.add")}</Button>}
        />
      ) : (
        <>
          {account.status === "reauth_needed" && <InfoBanner text={t("accounts.reauthNeeded")} />}
          <div className="grid items-start gap-3 lg:h-[clamp(28rem,calc(100svh-15rem),90rem)] lg:grid-cols-[12rem_minmax(0,22rem)_minmax(0,1fr)] lg:items-stretch">
            {folders.length > 0 && selectedFolderId !== null && (
              <div className={reading ? "hidden lg:contents" : "contents"}>
                <MailFolders folders={folders} selectedId={selectedFolderId} onSelect={workspace.handleSelectFolder} />
              </div>
            )}
            <MessageList
              className={`lg:col-start-2 lg:min-h-0 lg:overflow-y-auto ${reading ? "hidden lg:flex" : ""}`}
              title={folder?.displayName ?? t("messages.title")}
              icon={<FolderIcon path={folder?.path ?? ""} size={16} />}
              messages={workspace.messages}
              total={workspace.total}
              page={workspace.page}
              pageSize={MAIL_PAGE_SIZE}
              isLoading={workspace.isLoadingMessages}
              isSyncing={workspace.isSyncing}
              selectedUid={workspace.selectedUid}
              selectedUids={workspace.selectedUids}
              onSelect={workspace.setSelectedUid}
              onToggleSelect={workspace.handleToggleSelect}
              onToggleSelectAll={workspace.handleToggleSelectAll}
              onPageChange={workspace.setPage}
              onSync={workspace.handleSync}
              onBulkDelete={() => workspace.setConfirmBulkDelete(true)}
              isBulkDeleting={workspace.isBulkDeleting}
            />
            {selectedFolderId !== null && (
              <MessageDetail
                className={`lg:col-start-3 lg:min-h-0 lg:overflow-y-auto ${reading ? "" : "hidden lg:block"}`}
                accountId={account.id}
                folderId={selectedFolderId}
                message={selectedMessage}
                onClose={() => workspace.setSelectedUid(null)}
                onReply={workspace.handleReply}
              />
            )}
          </div>
        </>
      )}

      <AddAccountForm isOpen={workspace.showAddAccount} onDone={() => workspace.setShowAddAccount(false)} />
      <ComposeModal state={workspace.composeState} from={account?.email} onClose={() => workspace.setComposeState(null)} />
      <ConfirmDialog
        open={workspace.confirmBulkDelete}
        title={t("messages.bulkDeleteForeverTitle")}
        description={t("messages.bulkDeleteForeverDescription", { count: workspace.selectedUids.size })}
        confirmLabel={t("messages.bulkDeleteForever")}
        cancelLabel={t("addAccount.cancel")}
        loading={workspace.isBulkDeleting}
        onConfirm={workspace.handleConfirmBulkDelete}
        onCancel={() => workspace.setConfirmBulkDelete(false)}
        icon={<Trash size={20} />}
        danger
      />
    </div>
  );
}
