import { Button, Download, FileText, Trash } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface MaterialFileRowProps {
  name: string;
  size: number;
  removing?: boolean;
  /** Stored file that cannot be reached right now: both actions are off. */
  disabled?: boolean;
  onDownload?: () => void;
  onRemove?: () => void;
}

/** One attached file: its name, size and what can be done with it. */
export function MaterialFileRow({ name, size, removing, disabled, onDownload, onRemove }: MaterialFileRowProps) {
  const { t } = useNamespace("common");

  return (
    <li className="flex min-h-11 items-center gap-2 rounded-lg border border-(--tapiz-card-border) bg-(--tapiz-bg-soft) py-1 pr-1 pl-3">
      <FileText size={15} className="shrink-0 text-txt-3" />
      <span className="min-w-0 flex-1 truncate text-sm text-txt-1" title={name}>{name}</span>
      <span className="shrink-0 text-xs tabular-nums text-txt-4">{formatSize(size)}</span>
      {onDownload && (
        <Button variant="ghost" size="sm" icon={<Download size={15} />} title={t("common.download")} aria-label={`${t("common.download")}: ${name}`} disabled={disabled} onClick={onDownload} />
      )}
      {onRemove && (
        <Button variant="ghost" size="sm" icon={<Trash size={15} />} title={t("common.delete")} aria-label={`${t("common.delete")}: ${name}`} loading={removing} disabled={disabled} onClick={onRemove} />
      )}
    </li>
  );
}
