import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Book, Button, Check, FieldLabel, X } from "@tapizlabs/ui";

interface BankNameDialogProps {
  title: string;
  initialName?: string;
  confirmLabel: string;
  loading: boolean;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

/** Names a new question bank, or renames one. */
export function BankNameDialog({ title, initialName = "", confirmLabel, loading, onSubmit, onClose }: BankNameDialogProps) {
  const { t } = useTranslation("knowledge");
  const [name, setName] = useState(initialName);
  const submit = () => { if (name.trim()) onSubmit(name.trim()); };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="sm"
      icon={<Book size={18} />}
      title={title}
      footer={(
        <>
          <Button type="button" variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("banks.cancel")}</Button>
          <Button type="button" icon={<Check size={15} />} loading={loading} disabled={!name.trim()} onClick={submit}>{confirmLabel}</Button>
        </>
      )}
    >
      <form className="text-left" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <FieldLabel htmlFor="bank-name">{t("banks.nameLabel")}</FieldLabel>
        <input id="bank-name" autoFocus className="input-field w-full" value={name} onChange={(event) => setName(event.target.value)} placeholder={t("banks.namePlaceholder")} />
        <button type="submit" hidden />
      </form>
    </BaseModal>
  );
}
