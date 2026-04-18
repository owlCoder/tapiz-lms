// Accessible modal container rendered via a portal with backdrop and close-on-click-outside.
import { ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "../../icons";

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  showCloseButton?: boolean;
  icon?: ReactNode;
}

export function BaseModal({ isOpen, onClose, title, children, showCloseButton = true, icon }: BaseModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon && <span className="text-primary-600">{icon}</span>}
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          </div>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
