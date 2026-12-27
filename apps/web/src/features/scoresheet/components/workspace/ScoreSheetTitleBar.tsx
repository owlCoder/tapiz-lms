import { Input, Lock, Maximize, Minimize, SearchInput, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ToolButton } from "../../../../shared/components/ui/ToolButton";
import type { ScoreSheetToolbarProps } from "./scoreSheetToolbar.types";

/** The name of the open file, whether it is saved, the search and the full screen. */
export function ScoreSheetTitleBar(props: ScoreSheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  const fullscreenLabel = props.nativeFullscreenSupported
    ? (props.isFullscreen ? t("workspace.fullscreen.exit") : t("workspace.fullscreen.enter"))
    : (props.isFullscreen ? t("workspace.fullscreen.exitFocus") : t("workspace.fullscreen.enterFocus"));

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-3 py-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-accent) text-(--tapiz-on-accent)" aria-hidden="true">
        <Table size={16} />
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
        {props.renaming ? (
          <Input
            autoFocus
            className="w-64 max-w-full"
            defaultValue={props.sheetName}
            maxLength={100}
            aria-label={t("workspace.renameLabel")}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === "Enter") props.onRename(event.currentTarget.value);
              if (event.key === "Escape") props.onCancelRename();
            }}
            onBlur={(event) => props.onRename(event.currentTarget.value)}
          />
        ) : (
          <h2 className="min-w-0 truncate text-sm font-semibold text-txt-1" onDoubleClick={props.onStartRename}>{props.sheetName}</h2>
        )}
        <span aria-live="polite" aria-atomic="true" className="flex shrink-0 items-center gap-1.5 text-xs text-txt-3">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${props.saveState === "error" ? "bg-warn" : props.saveState === "saving" ? "animate-pulse bg-warning" : "bg-good"}`} />
          <span className="sr-only md:not-sr-only">{t(`workspace.save.${props.saveState}`)}</span>
        </span>
        {props.isLocked && (
          <span className="flex shrink-0 items-center gap-1 rounded-md border border-warn/25 bg-warn/8 px-1.5 py-0.5 text-2xs font-semibold text-warn">
            <Lock size={12} /> {t("workspace.locked")}
          </span>
        )}
      </div>
      <SearchInput
        value={props.searchQuery}
        onChange={props.onSearchChange}
        placeholder={t("toolbar.searchPlaceholder")}
        clearTitle={t("toolbar.clearSearch")}
        wrapperClassName="min-w-0 basis-full sm:ml-auto sm:basis-64"
      />
      {props.fullscreenAvailable && (
        <ToolButton title={fullscreenLabel} active={props.isFullscreen} onClick={() => { void props.onToggleFullscreen(); }}>
          {props.isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
        </ToolButton>
      )}
    </header>
  );
}
