import * as Icon from "../../../../../shared/components/icons";

interface DetailModalHeaderProps {
  title: string;
  submittedAt: string;
  showEditButton: boolean;
  showCloseButton: boolean;
  editLabel: string;
  onStartEdit: () => void;
  onClose: () => void;
}

export function DetailModalHeader({
  title,
  submittedAt,
  showEditButton,
  showCloseButton,
  editLabel,
  onStartEdit,
  onClose,
}: DetailModalHeaderProps) {
  return (
    <div className="shrink-0 flex items-center justify-between border-b border-b-[var(--color-border)] px-5 py-4">
      <div>
        <p className="text-sm font-semibold text-[var(--color-txt-1)]">{title}</p>
        <p className="mt-0.5 text-xs text-[var(--color-txt-4)]">{submittedAt}</p>
      </div>
      <div className="flex items-center gap-2">
        {showEditButton && (
          <button
            onClick={onStartEdit}
            className="flex items-center gap-1.5 border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-1.5 text-xs font-medium text-[var(--color-primary-400)] transition-colors duration-150"
          >
            <Icon.Edit size={13} /> {editLabel}
          </button>
        )}
        {showCloseButton && (
          <button onClick={onClose} className="p-1.5 text-[var(--color-txt-3)] transition-colors duration-150">
            <Icon.X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
