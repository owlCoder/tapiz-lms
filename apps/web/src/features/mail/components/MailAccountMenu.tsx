import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionMenu, Check, ConfirmDialog, Mail, Plus, Trash, User } from "@tapizlabs/ui";
import type { MailboxAccountDto } from "@tapizlabs/sdk/mailbox";
import { useDeleteMailAccount } from "../hooks/useMailbox";

interface MailAccountMenuProps {
  accounts: MailboxAccountDto[];
  selectedAccountId: number | null;
  onSelect: (accountId: number) => void;
  onAdd: () => void;
}

/** Switching, adding and removing mail accounts. */
export function MailAccountMenu({ accounts, selectedAccountId, onSelect, onAdd }: MailAccountMenuProps) {
  const { t } = useTranslation("mail");
  const [confirming, setConfirming] = useState(false);
  const { mutate: deleteAccount, isPending } = useDeleteMailAccount();
  const selected = accounts.find((account) => account.id === selectedAccountId);

  const items = [
    ...accounts.map((account) => ({
      key: `account-${account.id}`,
      label: account.email,
      icon: account.id === selectedAccountId ? <Check size={15} /> : <Mail size={15} />,
      onSelect: () => onSelect(account.id),
    })),
    { key: "add", label: t("accounts.add"), icon: <Plus size={15} />, onSelect: onAdd },
    ...(selected ? [{ key: "remove", label: t("accounts.remove"), icon: <Trash size={15} />, danger: true, onSelect: () => setConfirming(true) }] : []),
  ];

  return (
    <>
      <ActionMenu label={t("accounts.title")} icon={<User size={15} />} items={items} />
      <ConfirmDialog
        open={confirming}
        title={t("accounts.deleteTitle")}
        description={t("accounts.deleteDescription", { email: selected?.email ?? "" })}
        confirmLabel={t("accounts.remove")}
        cancelLabel={t("addAccount.cancel")}
        loading={isPending}
        onConfirm={() => { if (selected) deleteAccount(selected.id, { onSuccess: () => setConfirming(false) }); }}
        onCancel={() => setConfirming(false)}
        icon={<Trash size={20} />}
        danger
      />
    </>
  );
}
