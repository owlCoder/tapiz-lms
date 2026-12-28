import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ActionMenu, Button, ChevronLeft, Download, Ellipsis, FileText, Maximize, Minimize, Pdf, Redo, Save, Search, Undo,
} from "@stative/ui";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";

interface DocumentTitleBarProps {
  title: ReactNode;
  status: ReactNode;
  editable: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  fullscreen: boolean;
  exportingPdf: boolean;
  exportingArchive: boolean;
  pdfDisabled: boolean;
  archiveDisabled: boolean;
  onBack: () => void;
  onFind: () => void;
  onSave: () => void;
  onExportPdf: () => void;
  onExportArchive: () => void;
  onToggleFullscreen: () => void;
}

/** The open file's name and state, the search in its middle, and what leaves the program on the right. */
export function DocumentTitleBar(props: DocumentTitleBarProps) {
  const { t } = useTranslation("documents");

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-3 py-2">
      <ToolButton onClick={props.onBack} title={t("actions.back")}><ChevronLeft size={17} /></ToolButton>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-accent) text-(--tapiz-on-accent)" aria-hidden="true">
        <FileText size={16} />
      </span>
      <div className="min-w-0 flex-1 basis-32 sm:flex-none sm:basis-64">
        {props.title}
        <div className="flex min-h-4 items-center gap-1.5 text-2xs text-txt-3">{props.status}</div>
      </div>
      {props.editable && (
        <span className="flex items-center">
          <ToolButton onClick={props.onUndo} title={`${t("editor.undo")} (Ctrl+Z)`} disabled={!props.canUndo}><Undo size={15} /></ToolButton>
          <ToolButton onClick={props.onRedo} title={`${t("editor.redo")} (Ctrl+Y)`} disabled={!props.canRedo}><Redo size={15} /></ToolButton>
        </span>
      )}
      <button
        type="button"
        onClick={props.onFind}
        title={`${t("find.title")} (Ctrl+F)`}
        className="mx-auto hidden h-8 w-full max-w-sm cursor-pointer items-center gap-2 rounded-lg border border-(--tapiz-card-border) bg-(--tapiz-bg-surface) px-3 text-left text-xs text-txt-3 hover:border-txt-3 md:flex md:flex-1"
      >
        <Search size={14} aria-hidden="true" />
        {t("find.title")}
      </button>
      <span className="ml-auto flex items-center gap-1.5">
        <span className="md:hidden">
          <ToolButton onClick={props.onFind} title={t("find.title")}><Search size={15} /></ToolButton>
        </span>
        <ToolButton onClick={props.onToggleFullscreen} title={t(props.fullscreen ? "ribbon.exitFullscreen" : "ribbon.fullscreen")}>
          {props.fullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
        </ToolButton>
        <Button variant="primary" size="sm" icon={<Pdf size={14} />} loading={props.exportingPdf} disabled={props.pdfDisabled} onClick={props.onExportPdf}>{t("pdf.download")}</Button>
        <ActionMenu
          label={t("gallery.more")}
          icon={<Ellipsis size={16} />}
          buttonVariant="ghost"
          buttonIconOnly
          items={[
            { key: "save", label: `${t("actions.saveNow")} (Ctrl+S)`, icon: <Save size={15} />, disabled: !props.editable, onSelect: props.onSave },
            { key: "archive", label: t("actions.exportArchive"), icon: <Download size={15} />, loading: props.exportingArchive, disabled: props.archiveDisabled, onSelect: props.onExportArchive },
          ]}
        />
      </span>
    </header>
  );
}
