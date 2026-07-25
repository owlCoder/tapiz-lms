import * as Icon from "@tapizlabs/ui";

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
    <div className="flex shrink-0 items-center justify-between border-b border-border/60 bg-ink-100/45 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Icon.Eye size={17} /></span>
        <div>
        <p className="font-display text-sm-plus font-bold text-txt-1">{title}</p>
        <p className="mt-0.5 text-xs text-txt-4">{submittedAt}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {showEditButton && (
          <button
            onClick={onStartEdit}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-primary-300/24 bg-primary-300/8 px-3 text-xs font-semibold text-primary-300 transition-colors hover:bg-primary-300/14"
          >
            <Icon.Edit size={13} /> {editLabel}
          </button>
        )}
        {showCloseButton && (
          <button type="button" onClick={onClose} aria-label="Zatvori" className="grid size-9 place-items-center rounded-xl border border-transparent text-txt-3 transition-colors hover:border-border hover:bg-ink-300 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/45">
            <Icon.X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
