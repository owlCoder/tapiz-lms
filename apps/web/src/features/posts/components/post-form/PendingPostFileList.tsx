import { useTranslation } from "react-i18next";
import { Button, FileText, X } from "@tapizlabs/ui";
import { formatKilobytes } from "./utils";

interface PendingPostFileListProps {
  files: File[];
  onRemove: (index: number) => void;
}

/** Files picked for a new post, uploaded when it is created. */
export function PendingPostFileList({ files, onRemove }: PendingPostFileListProps) {
  const { t } = useTranslation("common");
  if (files.length === 0) return null;

  return (
    <ul className="overflow-hidden rounded-[10px] border border-border">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className="flex min-h-11 items-center gap-2 border-t border-border py-1 pl-3 pr-1 text-sm first:border-t-0">
          <FileText size={15} className="shrink-0 text-txt-3" />
          <span className="min-w-0 flex-1 truncate text-txt-1">{file.name}</span>
          <span className="shrink-0 font-mono text-xs text-txt-3">{formatKilobytes(file.size)}</span>
          <Button type="button" variant="ghost" size="sm" icon={<X size={15} />} title={t("common.delete")} aria-label={`${t("common.delete")}: ${file.name}`} onClick={() => onRemove(index)} />
        </li>
      ))}
    </ul>
  );
}
