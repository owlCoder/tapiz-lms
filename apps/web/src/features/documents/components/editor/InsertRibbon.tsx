import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { applyCaseTransform, type CaseTransform } from "./caseTransform";
import * as Icon from "@tapizlabs/ui";
import {
  LargeToolbarButton, RibbonActionButton, RibbonGroup, RibbonSeparator, Row,
  ToolbarSelect, TableIcon, ImageIcon, RuleIcon, LinkIcon, UnlinkIcon,
} from "./ribbonPrimitives";
import { TableSizePicker } from "../../../../shared/components/ui/table/TableSizePicker";

const CASE_TRANSFORMS: CaseTransform[] = ["upper", "lower", "title", "sentence"];

interface Props {
  editor: Editor;
  onImageClick: () => void;
  /** Disables the image button while an upload is in flight. */
  imageUploading?: boolean;
  /** Opens the link dialog for the current selection. */
  onLinkClick: () => void;
}

export function InsertRibbon({ editor, onImageClick, imageUploading, onLinkClick }: Props) {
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
          <LargeToolbarButton
            buttonRef={tableBtnRef}
            title={t("editor.table")}
            onClick={openTablePicker}
            active={tablePickerOpen}
            label={t("editor.table")}
          >
            <TableIcon size={22} />
          </LargeToolbarButton>
          {tablePickerOpen && (
            <TableSizePicker
              anchor={tableAnchor}
              formatSize={(rows, cols) => t("editor.tableSize", { rows, cols })}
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
          <LargeToolbarButton
            title={t("editor.image")}
            onClick={onImageClick}
            disabled={imageUploading}
            label={t("editor.image")}
          >
            <span className={imageUploading ? "animate-pulse" : undefined}><ImageIcon size={22} /></span>
          </LargeToolbarButton>
        </div>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Links */}
      <RibbonGroup label={t("editor.groupLinks")}>
        <div className="flex h-full items-center gap-1.5">
          <LargeToolbarButton
            title={editor.isActive("link") ? t("link.editTitle") : t("link.addTitle")}
            active={editor.isActive("link")}
            onClick={onLinkClick}
            label={editor.isActive("link") ? t("link.editTitle") : t("link.addTitle")}
          >
            <LinkIcon size={22} />
          </LargeToolbarButton>
          <div className="flex flex-col justify-center gap-0.5">
            <RibbonActionButton
              title={t("link.remove")}
              label={t("link.remove")}
              disabled={!editor.isActive("link")}
              onClick={() => editor.chain().focus().unsetLink().run()}
            >
              <UnlinkIcon size={14} />
            </RibbonActionButton>
            <RibbonActionButton
              title={t("link.open")}
              label={t("link.open")}
              disabled={!editor.isActive("link")}
              onClick={() => {
                const href = editor.getAttributes("link").href as string | undefined;
                if (href) window.open(href, "_blank", "noopener,noreferrer");
              }}
            >
              <Icon.ExternalLink size={14} />
            </RibbonActionButton>
          </div>
        </div>
      </RibbonGroup>

      <RibbonSeparator />

      {/* Page elements */}
      <RibbonGroup label={t("editor.groupText")}>
        <div className="flex h-full items-center gap-1.5">
          <LargeToolbarButton
            title={t("editor.horizontalRule")}
            label={t("editor.horizontalRule")}
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <RuleIcon size={22} />
          </LargeToolbarButton>
          <div className="flex flex-col justify-center gap-1">
            <Row>
              <span className="w-16 text-3xs font-medium text-txt-4">{t("editor.case")}</span>
            </Row>
          <ToolbarSelect
            title={t("editor.caseTransform")}
            value={""}
              width={150}
            onChange={(v) => { if (v) applyCaseTransform(editor, v as CaseTransform); }}
            options={[
              { value: "", label: t("editor.case") },
              ...CASE_TRANSFORMS.map((c) => ({ value: c, label: t(`editor.case_${c}`) })),
            ]}
          />
          </div>
        </div>
      </RibbonGroup>
    </>
  );
}
