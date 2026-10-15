import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FileDropzone, Select, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ArchiveImportSubjectDialogProps {
  open: boolean;
  subjects: { id: number; name: string; academicYear?: string }[];
  title: string;
  subjectLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Archive extensions/MIME types accepted by the optional dropzone. */
  accept?: string;
  importing?: boolean;
  onClose: () => void;
  /** Existing button flow: choose destination, then open the OS picker. */
  onConfirm: (subjectId: number) => void;
  /** Direct dropzone flow: destination and file are already known, so import immediately. */
  onFileSelected?: (subjectId: number, file: File) => void;
}

/**
 * Destination picker shared by Docs and Decks archive imports.
 *
 * Import is intentionally destination-first: the chosen subject is known before either the regular
 * OS picker or the drag-and-drop upload starts, so an archive can never silently fall back to
 * `subjects[0]`. The dropzone reuses the same `FileDropzone` component already used by post and
 * practical-activity attachments, keeping drag feedback and keyboard/file-picker behaviour aligned.
 */
export function ArchiveImportSubjectDialog({
  open,
  subjects,
  title,
  subjectLabel,
  confirmLabel,
  cancelLabel,
  accept,
  importing = false,
  onClose,
  onConfirm,
  onFileSelected,
}: ArchiveImportSubjectDialogProps) {
  const { t: tSubjects } = useTranslation("subjects");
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
          <Button icon={<Icon.X size={16} />} type="button" variant="secondary" fullWidth onClick={onClose} disabled={importing}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            fullWidth
            icon={<Icon.Upload size={14} />}
            loading={importing}
            disabled={subjectId == null || importing}
            onClick={() => { if (subjectId != null) onConfirm(subjectId); }}
          >
            {confirmLabel}
          </Button>
        </div>
      )}
    >
      <div className="space-y-5">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-txt-3">{subjectLabel}</span>
          <Select
            value={subjectId ?? ""}
            onChange={(event) => setSubjectId(Number(event.target.value))}
            aria-label={subjectLabel}
            className="w-full"
            disabled={importing}
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}{subject.academicYear ? ` · ${subject.academicYear}` : ""}
              </option>
            ))}
          </Select>
        </label>

        {accept && onFileSelected ? (
          <FileDropzone
            title={tSubjects("posts.dropzoneTitle")}
            dragActiveTitle={tSubjects("posts.dropzoneDragActive")}
            description={tSubjects("posts.dropzoneDescription")}
            actionLabel={importing ? tSubjects("posts.uploading") : confirmLabel}
            accept={accept}
            disabled={subjectId == null || importing}
            onFilesSelected={(files) => {
              const file = files[0];
              if (subjectId != null && file) onFileSelected(subjectId, file);
            }}
          />
        ) : null}
      </div>
    </SidePanel>
  );
}
