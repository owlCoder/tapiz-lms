// Accessible modal container rendered via a portal with backdrop and close-on-click-outside.
import { ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "../../icons";

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  xShown?: boolean;
  icon?: ReactNode;
  /** Controls max-width. Default is "md" (28rem). Use "lg" for wider content like version history. */
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeClass: Record<NonNullable<BaseModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
};

export function BaseModal({ isOpen, onClose, title, subtitle, children, icon, xShown = false, size = "md" }: BaseModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${sizeClass[size]} p-6 space-y-4`} style={{ animation: "var(--animate-scale-in)" }}>
        {/* Header with icon, title, and optional X button */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50 shrink-0">
                <span className="text-primary-600">{icon}</span>
              </div>
            )}
            <div>
              <h3 className="text-base font-semibold text-gray-900">{title}</h3>
              {subtitle && <p className="text-xs text-primary-600 mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {xShown && (
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors shrink-0"
              aria-label="Zatvori"
              title="Zatvori"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Modal content */}
        {children}
      </div>
    </div>,
    document.body
  );
}