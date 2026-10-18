import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Button, ConfirmDialog } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { MailboxAccountDto } from "@tapizlabs/sdk/mailbox";
import { useDeleteMailAccount } from "../hooks/useMailbox";

interface AccountListProps {
  accounts: MailboxAccountDto[];
  selectedAccountId: number | null;
  onSelect: (accountId: number) => void;
  onAddAccount: () => void;
}

function initials(account: MailboxAccountDto): string {
  const source = account.displayName || account.email;
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function AccountList({ accounts, selectedAccountId, onSelect, onAddAccount }: AccountListProps) {
  const { t } = useTranslation("mail");
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const { mutate: deleteAccount, isPending } = useDeleteMailAccount();

  const handleConfirmDelete = () => {
    if (pendingDeleteId === null) return;
    deleteAccount(pendingDeleteId, { onSuccess: () => setPendingDeleteId(null) });
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border/50 bg-ink-200/55 p-2">
      <div className="flex items-center justify-between">
        <h3 className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-txt-4">{t("accounts.title")}</h3>
        <Button type="button" size="sm" variant="ghost" icon={<Icon.Plus size={14} />} onClick={onAddAccount}>
          {t("accounts.add")}
        </Button>
      </div>

      {accounts.length === 0 ? (
        <p className="text-sm text-txt-3">{t("accounts.empty")}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {accounts.map((account) => {
            const selected = selectedAccountId === account.id;
            return (
              <li key={account.id}>
                <div
                  className={`group flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-sm transition-colors ${
                    selected
                      ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1 shadow-sm"
                      : "border-transparent bg-transparent text-txt-2 hover:border-border/70 hover:bg-ink-300/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(account.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        selected ? "bg-(--tapiz-bg-surface-muted) text-txt-2" : "bg-ink-300 text-txt-3"
                      }`}
                    >
                      {initials(account)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col items-start">
                      <span className="w-full truncate font-medium">{account.displayName || account.email}</span>
                      <span className="w-full truncate text-xs text-txt-3" title={account.email}>
                        {account.email}
                      </span>
                    </span>
                  </button>
                  {account.status === "reauth_needed" ? (
                    <Badge variant="warning">{t("accounts.reauthNeeded")}</Badge>
                  ) : null}
                  <button
                    type="button"
                    aria-label={t("accounts.remove")}
                    className="shrink-0 text-txt-4 opacity-0 transition-opacity hover:text-warn group-hover:opacity-100"
                    onClick={() => setPendingDeleteId(account.id)}
                  >
                    <Icon.Trash size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title={t("accounts.deleteTitle")}
        description={t("accounts.deleteDescription")}
        confirmLabel={t("accounts.remove")}
        cancelLabel={t("addAccount.cancel")}
        loading={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
        icon={<Icon.Trash size={20} />}
        danger
      />
    </div>
  );
}
