import { useEffect, useState } from "react";
import { Button, Select, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ArchiveImportSubjectDialogProps {
  open: boolean;
  subjects: { id: number; name: string; academicYear?: string }[];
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

  /* eslint-disable react-hooks/set-state-in-effect -- opening the panel resets the one local picker value. */
  useEffect(() => {
    if (open) setSubjectId(subjects[0]?.id ?? null);
  }, [open, subjects]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <SidePanel
      isOpen={open}
      onClose={onClose}
      title={title}
      icon={<Icon.Upload size={18} className="text-primary-300" />}
      closeLabel={cancelLabel}
      footer={(
        <div className="flex w-full gap-2">
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            fullWidth
            icon={<Icon.Upload size={14} />}
            disabled={subjectId == null}
            onClick={() => { if (subjectId != null) onConfirm(subjectId); }}
          >
            {confirmLabel}
          </Button>
        </div>
      )}
    >
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-txt-3">{subjectLabel}</span>
        <Select
          value={subjectId ?? ""}
          onChange={(event) => setSubjectId(Number(event.target.value))}
          aria-label={subjectLabel}
          className="w-full"
        >
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}{subject.academicYear ? ` · ${subject.academicYear}` : ""}
            </option>
          ))}
        </Select>
      </label>
    </SidePanel>
  );
}
