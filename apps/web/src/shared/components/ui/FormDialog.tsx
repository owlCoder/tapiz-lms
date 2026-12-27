import type { FormEvent, ReactNode } from "react";
import { BaseModal, Button, Check, FormError, X } from "@tapizlabs/ui";

interface FormDialogProps {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  saveLabel: string;
  cancelLabel: string;
  saving: boolean;
  /** True while a required field is missing. */
  disabled?: boolean;
  error?: string | null;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** A dialog that edits something: fields, then cancel and save. Enter saves. */
export function FormDialog({ title, subtitle, icon, size = "md", saveLabel, cancelLabel, saving, disabled = false, error, onSubmit, onClose, children }: FormDialogProps) {
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!disabled && !saving) onSubmit();
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose}>{cancelLabel}</Button>
          <Button icon={<Check size={14} />} loading={saving} disabled={disabled} onClick={() => submit()}>{saveLabel}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {children}
        <FormError message={error} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
