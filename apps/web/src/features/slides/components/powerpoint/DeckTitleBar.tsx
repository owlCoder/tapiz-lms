import { useTranslation } from "react-i18next";
import {
  ActionMenu, Button, ChevronLeft, Download, Ellipsis, Lock, Maximize, Minimize, Pdf, Play, Presentation, Redo, Save, Search, Undo, Unlock, Users,
  type ActionMenuItem,
} from "@stative/ui";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import type { DeckSaveStatus } from "../../hooks";
import { SaveIndicator } from "../toolbar/slide-toolbar/ToolbarPrimitives";

interface DeckTitleBarProps {
  title: string;
  editable: boolean;
  viewOnly: boolean;
  locked: boolean;
  saveStatus: DeckSaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  fullscreen: boolean;
  exportingPdf: boolean;
  exportingArchive: boolean;
  archiveDisabled: boolean;
  lockPending: boolean;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onFind: () => void;
  onPresent: () => void;
  onExportPdf: () => void;
  onExportArchive: () => void;
  onToggleFullscreen: () => void;
  /** Only the owner locks and shares. */
  onToggleLock?: () => void;
  onShare?: () => void;
}

/** The open file's name and state, the search in its middle, and presenting on the right. */
export function DeckTitleBar(props: DeckTitleBarProps) {
  const { t } = useTranslation("slides");
  const { title, editable, viewOnly, locked, saveStatus, onToggleLock, onShare } = props;

  const more: ActionMenuItem[] = [
    { key: "pdf", label: t("toolbar.exportPdf"), icon: <Pdf size={15} />, loading: props.exportingPdf, onSelect: props.onExportPdf },
    { key: "archive", label: t("actions.exportArchive"), icon: <Download size={15} />, loading: props.exportingArchive, disabled: props.archiveDisabled, onSelect: props.onExportArchive },
    { key: "save", label: `${t("toolbar.save")} (Ctrl+S)`, icon: <Save size={15} />, disabled: !editable, onSelect: props.onSave },
    ...(onToggleLock ? [{ key: "lock", label: t(locked ? "lock.unlockAction" : "lock.lockAction"), icon: locked ? <Unlock size={15} /> : <Lock size={15} />, loading: props.lockPending, onSelect: onToggleLock }] : []),
  ];

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-3 py-2">
      <ToolButton onClick={props.onBack} title={t("toolbar.back")}><ChevronLeft size={17} /></ToolButton>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-accent) text-(--tapiz-on-accent)" aria-hidden="true">
        <Presentation size={16} />
      </span>
      <div className="min-w-0 flex-1 basis-32 sm:flex-none sm:basis-64">
        <p className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-txt-1">{title}</span>
          {locked && <Lock size={13} aria-label={t("lock.statusBadge")} className="shrink-0 text-txt-3" />}
        </p>
        <p className="min-h-4 truncate text-2xs text-txt-3">
          {viewOnly ? t("access.viewOnly") : editable ? <SaveIndicator status={saveStatus} /> : locked ? t("lock.statusHint") : null}
        </p>
      </div>
      {editable && (
        <span className="flex items-center">
          <ToolButton onClick={props.onUndo} title={`${t("toolbar.undo")} (Ctrl+Z)`} disabled={!props.canUndo}><Undo size={15} /></ToolButton>
          <ToolButton onClick={props.onRedo} title={`${t("toolbar.redo")} (Ctrl+Y)`} disabled={!props.canRedo}><Redo size={15} /></ToolButton>
        </span>
      )}
      <button
        type="button"
        onClick={props.onFind}
        className="mx-auto hidden h-8 w-full max-w-sm cursor-pointer items-center gap-2 rounded-lg border border-(--tapiz-card-border) bg-(--tapiz-bg-surface) px-3 text-left text-xs text-txt-3 hover:border-txt-3 md:flex md:flex-1"
      >
        <Search size={14} aria-hidden="true" />
        {t("find.placeholder")}
      </button>
      <span className="ml-auto flex items-center gap-1.5">
        <span className="md:hidden">
          <ToolButton onClick={props.onFind} title={t("find.placeholder")}><Search size={15} /></ToolButton>
        </span>
        <ToolButton onClick={props.onToggleFullscreen} title={t(props.fullscreen ? "toolbar.exitFullscreenEditor" : "toolbar.fullscreenEditor")}>
          {props.fullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
        </ToolButton>
        {onShare && <Button variant="secondary" size="sm" icon={<Users size={14} />} onClick={onShare}>{t("share.action")}</Button>}
        <Button variant="primary" size="sm" data-help="present" icon={<Play size={14} />} onClick={props.onPresent}>{t("toolbar.present")}</Button>
        <ActionMenu label={t("gallery.more")} icon={<Ellipsis size={16} />} buttonVariant="ghost" buttonIconOnly items={more} />
      </span>
    </header>
  );
}
