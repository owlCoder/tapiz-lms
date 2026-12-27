import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Circle, Image, Minus, Spinner, Square, Table, Triangle, Type } from "@tapizlabs/ui";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { TableSizePicker } from "../../../../shared/components/ui/table/TableSizePicker";
import type { ShapeKind } from "../../models";

interface InsertGroupProps {
  imageUploading: boolean;
  onAddText: () => void;
  onAddImage: () => void;
  onAddTable: (rows: number, columns: number) => void;
  onAddShape: (shape: ShapeKind) => void;
  onAddLine: (endArrow?: boolean) => void;
}

export function InsertGroup({ imageUploading, onAddText, onAddImage, onAddTable, onAddShape, onAddLine }: InsertGroupProps) {
  const { t } = useTranslation("slides");
  const anchor = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState<{ top: number; left: number } | null>(null);

  // The picker is portalled, so it is placed by the button's position on screen.
  const openTable = () => {
    const rect = anchor.current?.getBoundingClientRect();
    setTable((open) => (open || !rect ? null : { top: rect.bottom + 4, left: rect.left }));
  };

  return (
    <div data-help="insert" className="flex shrink-0">
      <RibbonGroup label={t("ribbon.insert")}>
        <RibbonButton icon={<Type size={20} />} label={t("toolbar.text")} onClick={onAddText} />
        <RibbonButton icon={imageUploading ? <Spinner /> : <Image size={20} />} label={t("toolbar.addImage")} disabled={imageUploading} onClick={onAddImage} />
        <div ref={anchor}>
          <RibbonButton icon={<Table size={20} />} label={t("toolbar.addTable")} onClick={openTable} />
        </div>
        <div role="group" aria-label={t("gallery.shapes")} className="grid grid-cols-3 rounded-md border border-(--tapiz-card-border) p-0.5">
          <RibbonButton size="icon" icon={<Square size={15} />} label={t("toolbar.rect")} onClick={() => onAddShape("rect")} />
          <RibbonButton size="icon" icon={<Circle size={15} />} label={t("toolbar.ellipse")} onClick={() => onAddShape("ellipse")} />
          <RibbonButton size="icon" icon={<Triangle size={15} />} label={t("toolbar.triangle")} onClick={() => onAddShape("triangle")} />
          <RibbonButton size="icon" icon={<Minus size={15} />} label={t("toolbar.addLine")} onClick={() => onAddLine(false)} />
          <RibbonButton size="icon" icon={<ArrowRight size={15} />} label={t("toolbar.addArrow")} onClick={() => onAddLine(true)} />
        </div>
      </RibbonGroup>
      {table ? (
        <TableSizePicker
          anchor={table}
          formatSize={(rows, cols) => t("toolbar.tableSize", { rows, cols })}
          onClose={() => setTable(null)}
          onPick={(rows, cols) => { onAddTable(rows, cols); setTable(null); }}
        />
      ) : null}
    </div>
  );
}
