import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { TableSizePicker } from "../../../../../shared/components/ui/table/TableSizePicker";
import * as Icon from "@tapizlabs/ui";
import type { ShapeKind } from "../../../models";
import { RibbonAction, RibbonGroup, TableGlyph } from "./ToolbarPrimitives";

const SHAPES: { kind: ShapeKind; Glyph: React.ComponentType<{ size?: number }>; labelKey: string }[] = [
  { kind: "rect", Glyph: Icon.Square, labelKey: "toolbar.rect" },
  { kind: "ellipse", Glyph: Icon.Circle, labelKey: "toolbar.ellipse" },
  { kind: "triangle", Glyph: Icon.Triangle, labelKey: "toolbar.triangle" },
];

interface InsertRibbonProps {
  onAddText: () => void;
  onAddShape: (shape: ShapeKind) => void;
  onAddLine: (endArrow?: boolean) => void;
  onAddImage: () => void;
  onAddTable: (rows: number, columns: number) => void;
  imageUploading?: boolean;
  tablePickerOpen: boolean;
  tableAnchor: { top: number; left: number };
  tableAnchorRef: RefObject<HTMLDivElement | null>;
  onOpenTablePicker: () => void;
  onCloseTablePicker: () => void;
}

export function InsertRibbon({
  onAddText,
  onAddShape,
  onAddLine,
  onAddImage,
  onAddTable,
  imageUploading,
  tablePickerOpen,
  tableAnchor,
  tableAnchorRef,
  onOpenTablePicker,
  onCloseTablePicker,
}: InsertRibbonProps) {
  const { t } = useTranslation("slides");

  return (
    <>
      <RibbonGroup label={t("toolbar.textGroup")}>
        <RibbonAction
          icon={<Icon.Type size={15} />}
          label={t("toolbar.text")}
          onClick={onAddText}
        />
        <span className="px-1 text-3xs text-txt-4">{t("toolbar.textGroupHint")}</span>
      </RibbonGroup>
      <RibbonGroup label={t("toolbar.mediaGroup")}>
        <RibbonAction
          icon={<Icon.Image size={15} />}
          label={imageUploading ? t("toolbar.addImageBusy") : t("toolbar.addImage")}
          onClick={onAddImage}
          disabled={imageUploading}
        />
        <span className="px-1 text-3xs text-txt-4">{t("toolbar.mediaGroupHint")}</span>
      </RibbonGroup>
      <RibbonGroup label={t("toolbar.tableGroup")}>
        <div className="relative flex items-center" ref={tableAnchorRef}>
          <RibbonAction
            icon={<TableGlyph />}
            label={t("toolbar.addTable")}
            onClick={onOpenTablePicker}
          />
          {tablePickerOpen ? (
            <TableSizePicker
              anchor={tableAnchor}
              formatSize={(rows, cols) => t("toolbar.tableSize", { rows, cols })}
              onClose={onCloseTablePicker}
              onPick={(rows, cols) => {
                onAddTable(rows, cols);
                onCloseTablePicker();
              }}
            />
          ) : null}
        </div>
        <span className="px-1 text-3xs text-txt-4">{t("toolbar.tableGroupHint")}</span>
      </RibbonGroup>
      <RibbonGroup label={t("toolbar.shapesGroup")}>
        <div className="grid grid-cols-2 gap-x-1">
          {SHAPES.map(({ kind, Glyph, labelKey }) => (
            <RibbonAction
              key={kind}
              icon={<Glyph size={15} />}
              label={t(labelKey)}
              onClick={() => onAddShape(kind)}
            />
          ))}
        </div>
      </RibbonGroup>
      <RibbonGroup label={t("toolbar.linesGroup")}>
        <div className="grid grid-cols-2 gap-x-1">
          <RibbonAction
            icon={<Icon.Minus size={15} />}
            label={t("toolbar.addLine")}
            onClick={() => onAddLine(false)}
          />
          <RibbonAction
            icon={<Icon.ArrowRight size={15} />}
            label={t("toolbar.addArrow")}
            onClick={() => onAddLine(true)}
          />
        </div>
        <span className="px-1 text-3xs text-txt-4">{t("toolbar.linesGroupHint")}</span>
      </RibbonGroup>
    </>
  );
}
