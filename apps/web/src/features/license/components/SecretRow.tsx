import type { ReactNode } from "react";
import { Copy, Eye, EyeOff } from "@tapizlabs/ui";

export interface SecretRowProps {
  label: string;
  value: string;
  shown: boolean;
  copied: boolean;
  onToggle: () => void;
  onCopy: () => void;
  maskValue: (value: string) => string;
  copyLabel: string;
  copiedLabel: string;
  footer?: ReactNode;
}

export function SecretRow({ label, value, shown, copied, onToggle, onCopy, maskValue, copyLabel, copiedLabel, footer }: SecretRowProps) {
  return (
    <div className="rounded-lg min-w-0 space-y-1.5 border border-border bg-ink-300 px-4 py-3">
      <div className="text-[11px] font-semibold text-txt-4">{label}</div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="rounded-lg min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap border border-border bg-ink-200 px-3 py-2 font-mono text-[11px] text-txt-2">
          {shown ? value : maskValue(value)}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-lg inline-flex h-9 w-full items-center justify-center border border-border bg-ink-200 text-txt-3 transition-colors hover:border-primary-300 hover:text-txt-1 sm:w-9 sm:shrink-0"
          aria-label={shown ? "Hide value" : "Show value"}
        >
          {shown ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="rounded-lg inline-flex h-9 w-full items-center justify-center gap-1.5 border border-border bg-ink-200 px-3 text-[11px] font-semibold text-txt-3 transition-colors hover:border-primary-300 hover:text-txt-1 sm:w-auto sm:shrink-0"
        >
          <Copy size={13} />
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      {footer ? <div className="border-t border-border/70 pt-2">{footer}</div> : null}
    </div>
  );
}
