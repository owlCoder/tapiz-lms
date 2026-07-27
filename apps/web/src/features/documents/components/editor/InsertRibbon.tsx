import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { applyCaseTransform, type CaseTransform } from "./caseTransform";
import { RibbonGroup, RibbonSeparator, ToolbarButton, ToolbarSelect, TableIcon, ImageIcon, RuleIcon } from "./ribbonPrimitives";
import { TableInsertPicker } from "./TableInsertPicker";

const CASE_TRANSFORMS: CaseTransform[] = ["upper", "lower", "title", "sentence"];

interface Props {
  editor: Editor;
  onImageClick: () => void;
  /** Disables the image button while an upload is in flight. */
  imageUploading?: boolean;
}

export function InsertRibbon({ editor, onImageClick, imageUploading }: Props) {
  const { t } = useTranslation("documents");
  const tableBtnRef = useRef<HTMLButtonElement | null>(null);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [tableAnchor, setTableAnchor] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const openTablePicker = () => {
    const rect = tableBtnRef.current?.getBoundingClientRect();
    if (rect) setTableAnchor({ top: rect.bottom + 4, left: rect.left });
    setTablePickerOpen((o) => !o);
  };

  return (
    <>
      {/* Tables */}
      <RibbonGroup label={t("editor.table")}>
        <div className="relative flex h-full items-center">
          <button
            ref={tableBtnRef}
            type="button"
            title={t("editor.table")}
            onClick={openTablePicker}
            className={`flex h-14 w-13 flex-col items-center justify-center gap-1 rounded-xl border border-border/55 text-txt-1 transition-colors ${
              tablePickerOpen ? "bg-ink-400" : "bg-ink-300 hover:bg-ink-400"
            }`}
          >
            <TableIcon size={22} />
            <span className="text-[0.5625rem] leading-none">{t("editor.table")}</span>
          </button>
          {tablePickerOpen && (
            <TableInsertPicker
              anchor={tableAnchor}
              onClose={() => setTablePickerOpen(false)}
              onPick={(rows, cols) => {
                editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
                setTablePickerOpen(false);
              }}
            />
          )}
        </div>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Illustrations */}
      <RibbonGroup label={t("editor.image")}>
        <div className="flex h-full items-center">
          <button
            type="button"
            title={t("editor.image")}
            onClick={onImageClick}
            disabled={imageUploading}
            className="flex h-14 w-13 flex-col items-center justify-center gap-1 rounded-xl border border-border/55 bg-ink-300 text-txt-1 transition-colors hover:bg-ink-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className={imageUploading ? "animate-pulse" : undefined}><ImageIcon size={22} /></span>
            <span className="text-[0.5625rem] leading-none">{t("editor.image")}</span>
          </button>
        </div>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Text tools */}
      <RibbonGroup label={t("editor.groupText")}>
        <div className="flex h-full items-center gap-1">
          <ToolbarButton title={t("editor.horizontalRule")} onClick={() => editor.chain().focus().setHorizontalRule().run()}><RuleIcon /></ToolbarButton>
          <ToolbarSelect
            title={t("editor.caseTransform")}
            value={""}
            width={120}
            onChange={(v) => { if (v) applyCaseTransform(editor, v as CaseTransform); }}
            options={[
              { value: "", label: t("editor.case") },
              ...CASE_TRANSFORMS.map((c) => ({ value: c, label: t(`editor.case_${c}`) })),
            ]}
          />
        </div>
      </RibbonGroup>
    </>
  );
}
