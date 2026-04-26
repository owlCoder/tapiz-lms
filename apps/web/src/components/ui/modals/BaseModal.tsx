// Accessible modal container rendered via a portal with backdrop and close-on-click-outside.
import { ReactNode } from "react";
import { createPortal } from "react-dom";

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  showCloseButton?: boolean;
  icon?: ReactNode;
}

export function BaseModal({ isOpen, onClose, title, subtitle, children, icon }: BaseModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between">
          {/* Header with icon, title, and subtitle */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              {icon && <span className="text-primary-600">{icon}</span>}
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">
                {title}
              </h3>
              <p className="text-xs text-primary-600 mt-0.5">
                {subtitle}
              </p>
            </div>
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
