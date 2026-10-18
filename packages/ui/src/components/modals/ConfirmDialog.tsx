import { ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "../forms/Button";
import { X, Check, Trash, Info, WarningTriangle } from "../icons/index";
import { useModalLifecycle } from "./useModalLifecycle";

const dialogDefaults = { confirmLabel: "Confirm", cancelLabel: "Cancel" };

/** Set app-wide default labels (call from the host app, e.g. on i18n language change). */
export function setConfirmDialogDefaults(defaults: Partial<typeof dialogDefaults>) {
  Object.assign(dialogDefaults, defaults);
}

export interface ConfirmDialogProps {
  title: string;
  description?: ReactNode;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  icon?: ReactNode;
  danger?: boolean;
  open?: boolean;
}

export function ConfirmDialog({
  title,
  description,
  message,
  confirmLabel,
  cancelLabel,
  loading = false,
  onConfirm,
  onCancel,
  icon,
  danger = false,
  open = true,
}: ConfirmDialogProps) {
  const resolvedConfirm = confirmLabel ?? dialogDefaults.confirmLabel;
  const resolvedCancel = cancelLabel ?? dialogDefaults.cancelLabel;
  const resolvedDescription = description ?? message;
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalLifecycle(open, onCancel, dialogRef);
  if (!open) return null;

  const resolvedIcon = icon ?? (danger
    ? <WarningTriangle size={20} />
    : <Info size={20} />);

  return createPortal(
    <div
      role={danger ? "alertdialog" : "dialog"}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={resolvedDescription ? descriptionId : undefined}
      className="tapiz-backdrop fixed inset-0 z-300 flex items-center justify-center p-4"
      onClick={(event) => event.target === event.currentTarget && onCancel()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        aria-busy={loading || undefined}
        className="tapiz-dialog relative isolate w-full max-w-md overflow-hidden outline-none animate-scale-in motion-reduce:animate-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <span className="absolute -right-7 -top-8 h-28 w-28 rotate-12 tapiz-glyph [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.8]">{resolvedIcon}</span>
          <span className="absolute -bottom-10 -left-9 h-24 w-24 -rotate-12 tapiz-glyph-soft [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.8]">{resolvedIcon}</span>
        </div>

        <div className="relative z-10 flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${danger ? "border-warn/25 bg-warn/10 text-warn" : "tapiz-icon-tile border-transparent"}`}
            >
              {resolvedIcon}
            </div>
            <h3 id={titleId} className="min-w-0 font-display text-base font-semibold tracking-tight text-txt-1">
              {title}
            </h3>
          </div>

          {resolvedDescription ? (
            <div className="rounded-xl border border-(--tapiz-card-border) bg-ink-300/40 px-4 py-3.5">
              <div id={descriptionId} className="text-sm leading-6 text-txt-2">
                {resolvedDescription}
              </div>
            </div>
          ) : null}
        </div>

        <div className="tapiz-dialog-foot relative z-10 flex shrink-0 gap-2 px-4 py-3 sm:px-5">
          <Button
            variant="primary"
            size="sm"
            className="w-1/2"
            icon={danger ? <Trash size={13} /> : <Check size={13} />}
            onClick={onConfirm}
            loading={loading}
          >
            {resolvedConfirm}
          </Button>
          <Button variant="secondary" size="sm" className="w-1/2" icon={<X size={13} />} onClick={onCancel} disabled={loading}>
            {resolvedCancel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
