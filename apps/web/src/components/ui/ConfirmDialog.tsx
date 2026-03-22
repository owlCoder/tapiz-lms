import { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "./Spinner";

interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  icon?: ReactNode;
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
}: ConfirmDialogProps) {
  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm">
        {icon && (
          <div className="flex items-center justify-center w-12 h-12 bg-amber-50 rounded-xl mb-4 mx-auto">
            {icon}
          </div>
        )}
        <h3 className="text-base font-semibold text-gray-900 text-center mb-1">{title}</h3>
        <div className="text-sm text-gray-500 text-center mb-5">{description}</div>
        <div className="flex gap-2">
          <button onClick={onCancel} disabled={loading} className="btn-secondary flex-1 py-2">
            {cancelLabel}
          </button>
          <button onClick={onConfirm} disabled={loading} className="btn-primary flex-1 py-2">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner size={14} />
                Čekanje...
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
