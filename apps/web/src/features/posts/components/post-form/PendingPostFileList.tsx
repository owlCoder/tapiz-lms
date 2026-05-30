import * as Icon from "../../../../shared/components/icons";
import { formatKilobytes } from "./utils";

interface PendingPostFileListProps {
  files: File[];
  onRemove: (index: number) => void;
}

export function PendingPostFileList({ files, onRemove }: PendingPostFileListProps) {
  if (files.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      {files.map((file, index) => (
        <div
          key={`${file.name}-${index}`}
          className="flex items-center justify-between border border-[var(--color-border)] bg-[var(--color-ink-300)] px-2.5 py-1.5 text-xs"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Icon.FileText size={12} className="shrink-0 text-[var(--color-primary-300)]" />
            <span className="truncate text-[var(--color-txt-2)]">{file.name}</span>
            <span className="whitespace-nowrap text-[var(--color-txt-4)]">{formatKilobytes(file.size)}</span>
          </div>
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="ml-2 shrink-0 text-[var(--color-txt-4)] transition-colors duration-150 hover:text-[var(--color-danger)]"
          >
            <Icon.X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

