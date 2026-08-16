import { useEffect, useState } from "react";
import { BaseModal, Button, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ArchiveImportSubjectDialogProps {
  open: boolean;
  subjects: { id: number; name: string }[];
  title: string;
  subjectLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  onClose: () => void;
  onConfirm: (subjectId: number) => void;
}

/**
 * Destination picker shared by Docs and Decks archive imports.
 *
 * Import is intentionally a two-step flow: choose the destination first, then open the OS file
 * picker. That keeps `useArchiveImport` focused on file selection/upload while preventing a silent
 * fallback to `subjects[0]` when the empty state has no subject context.
 */
export function ArchiveImportSubjectDialog({
  open,
  subjects,
  title,
  subjectLabel,
  confirmLabel,
  cancelLabel,
  onClose,
  onConfirm,
}: ArchiveImportSubjectDialogProps) {
  const [subjectId, setSubjectId] = useState<number | null>(subjects[0]?.id ?? null);

  /* eslint-disable react-hooks/set-state-in-effect -- opening the modal resets the one local picker value. */
  useEffect(() => {
    if (open) setSubjectId(subjects[0]?.id ?? null);
  }, [open, subjects]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!open) return null;

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={title}
      icon={<Icon.Upload size={18} />}
      size="sm"
      xShown
      closeLabel={cancelLabel}
      footer={(
        <>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={<Icon.Upload size={14} />}
            disabled={subjectId == null}
            onClick={() => { if (subjectId != null) onConfirm(subjectId); }}
          >
            {confirmLabel}
          </Button>
        </>
      )}
    >
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-txt-3">{subjectLabel}</span>
        <Select
          value={subjectId ?? ""}
          onChange={(event) => setSubjectId(Number(event.target.value))}
          aria-label={subjectLabel}
        >
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </Select>
      </label>
    </BaseModal>
  );
}
