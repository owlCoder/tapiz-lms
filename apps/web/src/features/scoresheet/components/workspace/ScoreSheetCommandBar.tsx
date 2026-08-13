import type { ReactNode } from "react";
import { useState } from "react";
import {
  BarChart, Copy, Eye, FileUpload, Funnel, History, Lock, Plus, Repeat,
  SearchInput, Shield, Trash, Unlock, UserPlus,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SheetActionBar, type SheetWorkspaceActions } from "../sheet/SheetActionBar";

export interface ScoreSheetCommandBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  hiddenCount: number;
  isLocked: boolean;
  isReadOnly: boolean;
  hasFilter: boolean;
  isFilterOpen: boolean;
  isStatsOpen: boolean;
  onUnhideAll: () => void;
  onToggleFilter: () => void;
  onAddCol: () => void;
  onLockToggle: () => void;
  onToggleStats: () => void;
  actionBar: SheetWorkspaceActions;
}

type WorkspaceTab = "overview" | "insert" | "view";
const WORKSPACE_TABS: WorkspaceTab[] = ["overview", "insert", "view"];

function CommandGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="scoresheet-command-group" aria-label={label}>
      <div className="scoresheet-command-group-content">{children}</div>
      <span className="scoresheet-command-group-label">{label}</span>
    </section>
  );
}

function CommandOption({
  icon,
  label,
  onClick,
  disabled = false,
  active = false,
  danger = false,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active || undefined}
      className={`scoresheet-command-option${active ? " is-active" : ""}${danger ? " is-danger" : ""}`}
    >
      <span className="scoresheet-command-option-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export function ScoreSheetCommandBar(props: ScoreSheetCommandBarProps) {
  const { t } = useNamespace("scoresheet");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const busy = props.actionBar.exportingExcel || props.actionBar.exportingPdf;
  const { actionBar } = props;

  return (
    <div className="scoresheet-commandbar shrink-0 border-b border-border/55 bg-ink-100">
      <div role="tablist" aria-label={t("workspace.tabs.label")} className="scoresheet-workspace-tabs flex items-center gap-0.5 overflow-x-auto px-3">
        {WORKSPACE_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls="scoresheet-command-panel"
            onClick={() => setActiveTab(tab)}
            className={activeTab === tab ? "is-active" : ""}
          >
            {t(`workspace.tabs.${tab}`)}
          </button>
        ))}
      </div>

      <div key={activeTab} id="scoresheet-command-panel" role="tabpanel" className="scoresheet-command-panel overflow-x-auto px-3 py-1">
        {activeTab === "overview" && (
          <div className="scoresheet-command-layout">
            <CommandGroup label={t("workspace.groups.search")}>
              <SearchInput
                value={props.searchQuery}
                onChange={props.onSearchChange}
                placeholder={t("toolbar.searchPlaceholder")}
                clearTitle={t("toolbar.clearSearch")}
                wrapperClassName="w-56 shrink-0 sm:w-72"
              />
            </CommandGroup>
            {(props.hasFilter || props.hiddenCount > 0) && (
              <CommandGroup label={t("workspace.groups.table")}>
                {props.hasFilter && (
                  <CommandOption icon={<Funnel size={14} />} label={t("toolbar.filter")} onClick={props.onToggleFilter} active={props.isFilterOpen} />
                )}
                {props.hiddenCount > 0 && (
                  <CommandOption icon={<Eye size={14} />} label={t("toolbar.unhideAll", { count: props.hiddenCount })} onClick={props.onUnhideAll} />
                )}
              </CommandGroup>
            )}
            <CommandGroup label={t("workspace.groups.output")}>
              <SheetActionBar {...actionBar} />
            </CommandGroup>
          </div>
        )}

        {activeTab === "insert" && (
          <div className="scoresheet-command-layout">
            <CommandGroup label={t("workspace.groups.structure")}>
              <CommandOption icon={<Plus size={14} />} label={t("toolbar.addCol")} onClick={props.onAddCol} disabled={props.isReadOnly} active />
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.students")}>
              <CommandOption icon={<UserPlus size={14} />} label={t("toolbar.importStudents")} onClick={actionBar.onImportStudents} disabled={busy || actionBar.importStudentsDisabled} />
              <CommandOption icon={<FileUpload size={14} />} label={t("bulkImport.openButton")} onClick={actionBar.onBulkImport} disabled={busy || actionBar.bulkImportDisabled} />
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.transfer")}>
              <CommandOption icon={<Copy size={14} />} label={t("toolbar.copyColumns")} onClick={actionBar.onCopyColumns} disabled={busy || actionBar.copyColumnsDisabled} />
              <CommandOption icon={<Repeat size={14} />} label={t("transferPoints")} onClick={actionBar.onTransfer} disabled={busy} />
            </CommandGroup>
          </div>
        )}

        {activeTab === "view" && (
          <div className="scoresheet-command-layout">
            <CommandGroup label={t("workspace.groups.insights")}>
              <CommandOption icon={<BarChart size={14} />} label={t("statsTab")} onClick={props.onToggleStats} active={props.isStatsOpen} />
              <CommandOption icon={<History size={14} />} label={t("changeLog")} onClick={actionBar.onHistory} disabled={busy} />
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.safety")}>
              <CommandOption
                icon={props.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                label={props.isLocked ? t("unlock") : t("lock")}
                onClick={props.onLockToggle}
                active={props.isLocked}
              />
              <CommandOption
                icon={actionBar.deleteEnabled ? <Shield size={14} /> : <Trash size={14} />}
                label={actionBar.deleteEnabled ? t("advancedMenu.disableDeletion") : t("advancedMenu.enableDeletion")}
                onClick={actionBar.onToggleDeleteEnabled}
                disabled={busy}
                danger={!actionBar.deleteEnabled}
              />
            </CommandGroup>
          </div>
        )}
      </div>
    </div>
  );
}
