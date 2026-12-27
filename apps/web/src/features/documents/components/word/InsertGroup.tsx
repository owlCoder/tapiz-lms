import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { Image, Minus, Spinner } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { TableSizePicker } from "../../../../shared/components/ui/table/TableSizePicker";
import { LinkIcon, PageBreakIcon, TableIcon } from "../editor/editorIcons";

interface InsertGroupProps {
  editor: Editor;
  imageUploading: boolean;
  onImage: () => void;
  onLink: () => void;
}

export function InsertGroup({ editor, imageUploading, onImage, onLink }: InsertGroupProps) {
  const { t } = useTranslation("documents");
  const anchor = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState<{ top: number; left: number } | null>(null);

  // The picker is portalled, so it is placed by the button's position on screen.
  const openTable = () => {
    const rect = anchor.current?.getBoundingClientRect();
    setTable((open) => (open || !rect ? null : { top: rect.bottom + 4, left: rect.left }));
  };

  return (
    <RibbonGroup label={t("word.group.insert")}>
      <div data-help="insert" className="flex gap-1">
        <div ref={anchor}>
          <RibbonButton icon={<TableIcon size={20} />} label={t("editor.table")} onClick={openTable} />
        </div>
        <RibbonButton icon={imageUploading ? <Spinner /> : <Image size={20} />} label={t("editor.image")} disabled={imageUploading} onClick={onImage} />
        <RibbonButton icon={<LinkIcon size={20} />} label={t("editor.link")} onClick={onLink} />
        <RibbonButton icon={<Minus size={20} />} label={t("editor.line")} onClick={() => editor.chain().focus().setHorizontalRule().run()} />
        <RibbonButton icon={<PageBreakIcon size={20} />} label={t("word.break")} title={t("layout.pageBreak")} onClick={() => editor.chain().focus().setPageBreak().run()} />
      </div>
      {table ? (
        <TableSizePicker
          anchor={table}
          formatSize={(rows, cols) => t("editor.tableSize", { rows, cols })}
          onClose={() => setTable(null)}
          onPick={(rows, cols) => { editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run(); setTable(null); }}
        />
      ) : null}
    </RibbonGroup>
  );
}
