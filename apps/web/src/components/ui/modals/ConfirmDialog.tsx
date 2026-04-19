// Confirmation dialog with title, description, and confirm/cancel actions.
import { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "../forms/Button";
import { Check, X } from "../../icons";

interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  icon?: ReactNode;
  danger?: boolean;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Potvrdi",
  cancelLabel = "Odustani",
  loading = false,
  onConfirm,
  onCancel,
  icon,
  danger = false,
}: ConfirmDialogProps) {
  return createPortal(
    <div className="fixed inset-0 z-300 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm" style={{ animation: "var(--animate-scale-in)" }}>
        {icon && (
          <div className={`flex items-center justify-center w-12 h-12 rounded-xl mb-4 mx-auto ${danger ? "text-red-600 bg-red-50" : "bg-primary-50 text-primary-600"}`}>
            {icon}
          </div>
        )}
        <h3 className="text-base font-semibold text-gray-900 text-center mb-1">{title}</h3>
        <div className="text-sm text-gray-500 text-center mb-5">{description}</div>
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onCancel} disabled={loading} icon={<X size={14} />}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            fullWidth
            onClick={onConfirm}
            loading={loading}
            icon={<Check size={14} />}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
