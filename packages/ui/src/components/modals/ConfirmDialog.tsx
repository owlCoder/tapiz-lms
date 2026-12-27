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
  /** Icon of the confirm button; a check, or a bin for destructive actions, when not given. */
  confirmIcon?: ReactNode;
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
  confirmIcon,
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
      className="tapiz-backdrop fixed inset-0 z-300 flex items-end justify-center sm:items-center sm:p-4"
      onClick={(event) => event.target === event.currentTarget && onCancel()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        aria-busy={loading || undefined}
        className="tapiz-dialog relative isolate w-full overflow-hidden outline-none animate-scale-in motion-reduce:animate-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 sm:max-w-md"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative z-10 flex items-start gap-4 p-5 sm:p-6">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${danger ? "bg-warn/10 text-warn" : "tapiz-icon-tile"}`}
          >
            {resolvedIcon}
          </div>
          <div className="min-w-0 flex-1">
            <h3 id={titleId} className="font-display text-base font-semibold tracking-tight text-txt-1">
              {title}
            </h3>
            {resolvedDescription ? (
              <div id={descriptionId} className="mt-1.5 text-sm leading-6 text-txt-2">
                {resolvedDescription}
              </div>
            ) : null}
          </div>
        </div>

        <div className="tapiz-dialog-foot relative z-10 flex shrink-0 flex-wrap justify-end gap-2 px-5 py-3.5 max-sm:pb-[max(0.875rem,env(safe-area-inset-bottom))] max-sm:[&>button]:flex-1">
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={loading}>
            {resolvedCancel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            icon={confirmIcon ?? (danger ? <Trash size={15} /> : <Check size={15} />)}
            onClick={onConfirm}
            loading={loading}
          >
            {resolvedConfirm}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
