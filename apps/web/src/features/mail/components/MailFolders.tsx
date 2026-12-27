import { useTranslation } from "react-i18next";
import { Select } from "@tapizlabs/ui";
import type { MailboxFolderDto } from "@tapizlabs/sdk/mailbox";
import { FolderIcon } from "./FolderIcon";

interface MailFoldersProps {
  folders: MailboxFolderDto[];
  selectedId: number;
  onSelect: (folderId: number) => void;
}

/** The folders of an account: a column on a wide screen, a drop-down on a narrow one. */
export function MailFolders({ folders, selectedId, onSelect }: MailFoldersProps) {
  const { t } = useTranslation("mail");

  return (
    <>
      <div className="lg:hidden">
        <Select aria-label={t("folders.label")} value={selectedId} onChange={(event) => onSelect(Number(event.target.value))}>
          {folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.displayName}</option>)}
        </Select>
      </div>
      <nav aria-label={t("folders.label")} data-help="folders" className="hidden min-h-0 overflow-y-auto rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-2 shadow-(--tapiz-card-shadow) lg:block">
        <ul className="space-y-0.5">
          {folders.map((folder) => {
            const selected = folder.id === selectedId;
            return (
              <li key={folder.id}>
                <button
                  type="button"
                  aria-current={selected || undefined}
                  onClick={() => onSelect(folder.id)}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-lg py-2 pl-4 pr-2.5 text-left text-sm font-medium ${selected ? "tapiz-list-selected" : "text-txt-2 hover:bg-(--tapiz-hover)"}`}
                >
                  <FolderIcon path={folder.path} />
                  <span className="min-w-0 truncate">{folder.displayName}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
