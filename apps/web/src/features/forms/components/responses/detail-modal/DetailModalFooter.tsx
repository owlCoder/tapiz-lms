import * as Icon from "@tapizlabs/ui";

interface DetailModalFooterProps {
  editing: boolean;
  saving: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  saveLabel: string;
  savingLabel: string;
  cancelLabel: string;
  prevLabel: string;
  nextLabel: string;
  keyboardHintLabel: string;
  onCancelEdit: () => void;
  onSave: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

export function DetailModalFooter({
  editing,
  saving,
  hasPrev,
  hasNext,
  saveLabel,
  savingLabel,
  cancelLabel,
  prevLabel,
  nextLabel,
  keyboardHintLabel,
  onCancelEdit,
  onSave,
  onPrev,
  onNext,
}: DetailModalFooterProps) {
  return (
    <div className="flex shrink-0 items-center justify-between border-t border-border/60 bg-ink-100/45 px-5 py-3.5">
      {editing ? (
        <>
          <button
            onClick={onCancelEdit}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-border/65 px-3 text-xs font-semibold text-txt-3 transition-colors hover:bg-ink-300/55 hover:text-txt-1"
          >
            <Icon.X size={13} /> {cancelLabel}
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-primary-500 px-4 text-xs font-semibold text-white transition-colors disabled:opacity-60"
          >
            {saving ? savingLabel : <><Icon.Check size={13} /> {saveLabel}</>}
          </button>
        </>
      ) : (
        <>
          <button
            onClick={onPrev ?? undefined}
            disabled={!hasPrev}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-border/55 px-3 text-sm font-medium text-txt-3 transition-colors disabled:cursor-not-allowed disabled:opacity-30 sm:text-xs"
          >
            <Icon.ChevronLeft size={14} /> {prevLabel}
          </button>
          <span className="hidden text-xs text-txt-4 sm:inline">{keyboardHintLabel}</span>
          <button
            onClick={onNext ?? undefined}
            disabled={!hasNext}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-border/55 px-3 text-sm font-medium text-txt-3 transition-colors disabled:cursor-not-allowed disabled:opacity-30 sm:text-xs"
          >
            {nextLabel} <Icon.ChevronRight size={14} />
          </button>
        </>
      )}
    </div>
  );
}
