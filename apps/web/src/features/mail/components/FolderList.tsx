import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { MailboxFolderDto } from "@tapizlabs/sdk/mailbox";

interface FolderListProps {
  folders: MailboxFolderDto[];
  selectedFolderId: number | null;
  onSelect: (folderId: number) => void;
}

function folderIcon(path: string) {
  const normalized = path.toLowerCase();
  if (normalized.includes("inbox")) return Icon.Mail;
  if (normalized.includes("sent")) return Icon.ExternalLink;
  if (normalized.includes("trash") || normalized.includes("deleted")) return Icon.Trash;
  if (normalized.includes("draft")) return Icon.FileText;
  if (normalized.includes("spam") || normalized.includes("junk")) return Icon.X;
  return Icon.Layers;
}

export function FolderList({ folders, selectedFolderId, onSelect }: FolderListProps) {
  const { t } = useTranslation("mail");

  if (folders.length === 0) {
    return <p className="text-sm text-txt-3">{t("folders.empty")}</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {folders.map((folder) => {
        const FolderIcon = folderIcon(folder.path);
        const selected = selectedFolderId === folder.id;
        return (
          <li key={folder.id}>
            <button
              type="button"
              onClick={() => onSelect(folder.id)}
              className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                selected
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) font-medium text-txt-1 shadow-sm"
                  : "border-transparent text-txt-2 hover:border-border/60 hover:bg-ink-300/70"
              }`}
            >
              <FolderIcon size={14} className={selected ? "text-primary-300" : "text-txt-4"} />
              <span className="truncate">{folder.displayName}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
