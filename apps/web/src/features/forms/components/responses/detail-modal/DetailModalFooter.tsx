import { Button, Check, ChevronLeft, ChevronRight, Edit, X } from "@tapizlabs/ui";

interface DetailModalFooterProps {
  editing: boolean;
  saving: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  showEditButton: boolean;
  editLabel: string;
  saveLabel: string;
  cancelLabel: string;
  prevLabel: string;
  nextLabel: string;
  keyboardHintLabel: string;
  onStartEdit: () => void;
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
  showEditButton,
  editLabel,
  saveLabel,
  cancelLabel,
  prevLabel,
  nextLabel,
  keyboardHintLabel,
  onStartEdit,
  onCancelEdit,
  onSave,
  onPrev,
  onNext,
}: DetailModalFooterProps) {
  if (editing) {
    return (
      <div className="flex w-full items-center justify-end gap-2">
        <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={onCancelEdit} disabled={saving}>
          {cancelLabel}
        </Button>
        <Button variant="primary" size="sm" icon={<Check size={14} />} onClick={onSave} loading={saving}>
          {saveLabel}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-between gap-2">
      <Button variant="secondary" size="sm" icon={<ChevronLeft size={14} />} onClick={onPrev ?? undefined} disabled={!hasPrev}>
        {prevLabel}
      </Button>
      <div className="flex items-center gap-3">
        <span className="hidden text-xs text-txt-4 md:inline">{keyboardHintLabel}</span>
        {showEditButton && (
          <Button variant="muted-primary" size="sm" icon={<Edit size={14} />} onClick={onStartEdit}>
            {editLabel}
          </Button>
        )}
      </div>
      <Button variant="secondary" size="sm" iconRight={<ChevronRight size={14} />} onClick={onNext ?? undefined} disabled={!hasNext}>
        {nextLabel}
      </Button>
    </div>
  );
}
