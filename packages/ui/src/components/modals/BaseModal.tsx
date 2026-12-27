import { ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "../icons/index";
import { useModalLifecycle } from "./useModalLifecycle";

export interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /**
   * Actions pinned below the scrollable body. Use this rather than putting buttons at the end of
   * `children`: content there scrolls away, so in a tall dialog the confirm action is only
   * reachable after scrolling to the bottom.
   */
  footer?: ReactNode;
  xShown?: boolean;
  icon?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  closeLabel?: string;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
}

const sizeClass: Record<NonNullable<BaseModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  "2xl": "max-w-4xl",
};

export function BaseModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  icon,
  xShown = false,
  size = "md",
  closeLabel = "Close dialog",
  closeOnBackdrop = true,
  closeOnEscape = true,
}: BaseModalProps) {
  const titleId = useId();
  const subtitleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalLifecycle(isOpen, onClose, dialogRef, closeOnEscape);
  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className="tapiz-backdrop fixed inset-0 z-300 flex items-end justify-center sm:items-center sm:p-4"
      onClick={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`tapiz-dialog relative isolate flex max-h-[92dvh] w-full sm:max-h-[min(80vh,48rem)] ${sizeClass[size]} flex-col overflow-hidden outline-none animate-scale-in max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:max-w-none`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="tapiz-dialog-head relative z-10 flex min-h-18 shrink-0 items-center justify-between gap-3 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center tapiz-icon-tile rounded-xl">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 id={titleId} className="font-display text-base font-semibold tracking-tight text-txt-1">{title}</h3>
              {subtitle && (
                <p id={subtitleId} className="mt-0.5 text-[0.8125rem] leading-relaxed text-txt-3">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {xShown && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-txt-3 transition-colors hover:border-border hover:bg-ink-300 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/45"
              aria-label={closeLabel}
              title={closeLabel}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
          {children}
        </div>
        {footer ? (
          <div className="tapiz-dialog-foot relative z-10 flex shrink-0 flex-wrap items-center justify-end gap-2 px-4 py-3.5 max-sm:pb-[max(0.875rem,env(safe-area-inset-bottom))] max-sm:[&>button]:flex-1 sm:px-5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
