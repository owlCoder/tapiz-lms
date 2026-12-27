import { ReactNode, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "../icons/index";
import { acquireBodyScrollLock } from "./scrollLock";

export interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  /** Optional sticky footer area (e.g. submit/cancel buttons). */
  footer?: ReactNode;
  children: ReactNode;
  width?: "md" | "lg" | "xl";
  /** Kept for callers from the time the panel slid in from a side. */
  side?: "left" | "right";
  closeLabel?: string;
  /** Hide the header's X button — set false when the footer already has its own cancel/close action. Defaults to true. */
  showCloseButton?: boolean;
}

// Max width in rem per size. Applied via inline style (not a Tailwind class) so the
// panel is not full-width even when the consuming app does not scan this dist with
// Tailwind's `@source` — the responsive `sm:max-w-*` utilities would otherwise be
// purged and the panel would span the whole viewport.
const widthRem: Record<NonNullable<SidePanelProps["width"]>, number> = {
  md: 28,
  lg: 42,
  xl: 48,
};

const MOBILE_QUERY = "(max-width: 639px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// Single source of truth for enter/exit timing. The slide transition and the
// unmount timer share this duration so open and close feel identical and the
// panel never unmounts before the exit transition finishes.
const TRANSITION_MS = 240;
const TRANSITION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * A dialog for create and edit forms that stays mounted through its exit: centred on wide
 * screens, a sheet from the bottom on phones. Pass `closeLabel` for the close button.
 */
export function SidePanel({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  footer,
  children,
  width = "md",
  closeLabel = "Close panel",
  showCloseButton = true,
}: SidePanelProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(isOpen);
  const [shown, setShown] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches,
  );
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  // Sync during render (React pattern, avoids setState-in-effect).
  if (isOpen && !mounted) setMounted(true);
  if (!isOpen && shown) setShown(false);

  useEffect(() => {
    if (isOpen) {
      // Double rAF: first paint must render the hidden state before transitioning.
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(raf);
    }
    const timer = setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    const mobileMq = window.matchMedia(MOBILE_QUERY);
    const motionMq = window.matchMedia(REDUCED_MOTION_QUERY);
    const sync = () => {
      setIsMobile(mobileMq.matches);
      setReduceMotion(motionMq.matches);
    };
    sync();
    mobileMq.addEventListener("change", sync);
    motionMq.addEventListener("change", sync);
    return () => {
      mobileMq.removeEventListener("change", sync);
      motionMq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const releaseBodyScrollLock = acquireBodyScrollLock();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      releaseBodyScrollLock();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted) return null;

  // Applied inline so it works in any consumer regardless of its Tailwind `@source` scan.
  const panelStyle: React.CSSProperties = {
    maxWidth: isMobile ? "100%" : `${widthRem[width]}rem`,
    maxHeight: isMobile ? "92dvh" : "min(86vh, 52rem)",
    transform: shown ? "none" : isMobile ? "translateY(100%)" : "translateY(0.75rem) scale(0.98)",
    transition: reduceMotion ? "none" : `transform ${TRANSITION_MS}ms ${TRANSITION_EASE}`,
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={`tapiz-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center ${shown ? "opacity-100" : "opacity-0"}`}
      style={{
        padding: isMobile ? 0 : "1rem",
        transition: reduceMotion ? "none" : `opacity ${TRANSITION_MS}ms ${TRANSITION_EASE}`,
        // Chromium insets fixed elements by the root's reserved scrollbar gutter
        // (scrollbar-gutter: stable in theme.css): extend past it so the backdrop
        // reaches the true viewport edge. The var is set by the body scroll lock.
        right: "calc(-1 * var(--tapiz-scrollbar-comp, 0px))",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onWheel={(e) => e.preventDefault()}
      onTouchMove={(e) => e.preventDefault()}
    >
      <div
        className="tapiz-dialog relative isolate flex w-full flex-col overflow-hidden max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0"
        style={panelStyle}
      >
        <div className="tapiz-dialog-head relative z-10 flex shrink-0 items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center tapiz-icon-tile rounded-xl">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 id={titleId} className="truncate font-display text-base font-semibold tracking-tight text-txt-1">{title}</h3>
              {subtitle && (
                <p className="mt-0.5 truncate text-[0.8125rem] text-txt-3">{subtitle}</p>
              )}
            </div>
          </div>
          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              title={closeLabel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-txt-3 transition-colors hover:border-border hover:bg-ink-300 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/45"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div
          className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {children}
        </div>
        {footer && <div className="tapiz-dialog-foot relative z-10 shrink-0 px-4 py-3.5 max-sm:pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
