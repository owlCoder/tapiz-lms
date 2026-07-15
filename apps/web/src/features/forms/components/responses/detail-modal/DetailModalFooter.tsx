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
    <div className="shrink-0 flex items-center justify-between border-t border-t-border px-5 py-3">
      {editing ? (
        <>
          <button
            onClick={onCancelEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-txt-3 transition-colors duration-150"
          >
            <Icon.X size={13} /> {cancelLabel}
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex items-center gap-1.5 bg-primary-500 px-4 py-1.5 text-xs font-medium text-white transition-colors duration-150 disabled:opacity-60"
          >
            {saving ? savingLabel : <><Icon.Check size={13} /> {saveLabel}</>}
          </button>
        </>
      ) : (
        <>
          <button
            onClick={onPrev ?? undefined}
            disabled={!hasPrev}
            className="flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-txt-3 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-30 sm:py-1.5 sm:text-xs"
          >
            <Icon.ChevronLeft size={14} /> {prevLabel}
          </button>
          <span className="hidden text-xs text-txt-4 sm:inline">{keyboardHintLabel}</span>
          <button
            onClick={onNext ?? undefined}
            disabled={!hasNext}
            className="flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-txt-3 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-30 sm:py-1.5 sm:text-xs"
          >
            {nextLabel} <Icon.ChevronRight size={14} />
          </button>
        </>
      )}
    </div>
  );
}

