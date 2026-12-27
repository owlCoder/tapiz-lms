import { useState } from "react";
import { ActionMenu, Folder, Ellipsis } from "@tapizlabs/ui";
import type { LibraryFolder } from "./LibraryFrame.types";

interface FolderTileProps {
  folder: LibraryFolder;
  active: boolean;
  nested: boolean;
  /** MIME-like type of the cards that may be dropped here. */
  dragType: string;
  onOpen: () => void;
  onDropItem: (id: number) => void;
}

/** One folder in the rail of a `LibraryFrame`. */
export function FolderTile({ folder, active, nested, dragType, onOpen, onDropItem }: FolderTileProps) {
  const [over, setOver] = useState(false);

  return (
    <li
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(dragType)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const id = Number(event.dataTransfer.getData(dragType));
        if (id) onDropItem(id);
      }}
      className={`flex min-w-0 items-center gap-1 rounded-lg pr-1 ${nested ? "ml-5" : ""} ${over ? "outline-2 outline-(--tapiz-accent)" : ""} ${active ? "bg-(--tapiz-accent-soft)" : "hover:bg-(--tapiz-hover)"}`}
    >
      <button type="button" onClick={onOpen} aria-current={active ? "true" : undefined} className="flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 pl-2.5 text-left">
        <Folder size={17} aria-hidden className="shrink-0 text-txt-2" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{folder.name}</span>
        <span className="shrink-0 text-xs tabular-nums text-txt-4">{folder.count}</span>
      </button>
      {folder.actions.length > 0 && <ActionMenu label={folder.menuLabel} icon={<Ellipsis size={16} />} buttonVariant="ghost" buttonIconOnly items={folder.actions} />}
    </li>
  );
}
