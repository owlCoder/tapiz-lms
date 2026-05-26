import * as Icon from "../../../../../shared/components/icons";

interface DetailModalFooterProps {
  editing: boolean;
  saving: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  saveLabel: string;
  savingLabel: string;
  cancelLabel: string;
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
  onCancelEdit,
  onSave,
  onPrev,
  onNext,
}: DetailModalFooterProps) {
  return (
    <div className="shrink-0 flex items-center justify-between border-t border-t-[var(--color-border)] px-5 py-3">
      {editing ? (
        <>
          <button
            onClick={onCancelEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-txt-3)] transition-colors duration-150"
          >
            <Icon.X size={13} /> {cancelLabel}
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex items-center gap-1.5 bg-[var(--color-primary-600)] px-4 py-1.5 text-xs font-medium text-white transition-colors duration-150 disabled:opacity-60"
          >
            {saving ? savingLabel : <><Icon.Check size={13} /> {saveLabel}</>}
          </button>
        </>
      ) : (
        <>
          <button
            onClick={onPrev ?? undefined}
            disabled={!hasPrev}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-txt-3)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Icon.ChevronLeft size={14} /> Prethodni
          </button>
          <span className="text-xs text-[var(--color-txt-4)]">← → navigacija</span>
          <button
            onClick={onNext ?? undefined}
            disabled={!hasNext}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-txt-3)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-30"
          >
            Sledeći <Icon.ChevronRight size={14} />
          </button>
        </>
      )}
    </div>
  );
}
