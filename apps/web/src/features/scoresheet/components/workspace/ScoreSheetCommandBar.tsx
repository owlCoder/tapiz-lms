import type { ReactNode } from "react";
import { useState } from "react";
import {
  ActionMenu, BarChart, Button, Copy, Eye, FileUpload, Funnel, History, Lock, Plus, Repeat,
  SearchInput, Shield, SlidersHorizontal, Trash, Unlock, UserPlus,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SheetActionBar, type SheetActionBarProps } from "../sheet/SheetActionBar";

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
  actionBar: SheetActionBarProps;
}

type WorkspaceTab = "overview" | "insert" | "view";
const WORKSPACE_TABS: WorkspaceTab[] = ["overview", "insert", "view"];

function CommandGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="scoresheet-command-group" aria-label={label}>
      <span className="scoresheet-command-group-label">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-1">{children}</div>
    </section>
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

      <div key={activeTab} id="scoresheet-command-panel" role="tabpanel" className="scoresheet-command-panel overflow-x-auto px-3 py-2">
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
            <CommandGroup label={t("workspace.groups.output")}>
              <SheetActionBar {...actionBar} />
            </CommandGroup>
          </div>
        )}

        {activeTab === "insert" && (
          <div className="scoresheet-command-layout">
            <CommandGroup label={t("workspace.groups.structure")}>
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={props.onAddCol} disabled={props.isReadOnly}>
                {t("toolbar.addCol")}
              </Button>
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.students")}>
              <ActionMenu
                label={t("workspace.groups.students")}
                icon={<UserPlus size={14} />}
                buttonSize="sm"
                buttonVariant="secondary"
                items={[
                  { key: "students", label: t("toolbar.importStudents"), icon: <UserPlus size={14} />, onSelect: actionBar.onImportStudents, disabled: busy || actionBar.importStudentsDisabled },
                  { key: "bulk", label: t("bulkImport.openButton"), icon: <FileUpload size={14} />, onSelect: actionBar.onBulkImport, disabled: busy || actionBar.bulkImportDisabled },
                ]}
              />
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.transfer")}>
              <ActionMenu
                label={t("workspace.groups.transfer")}
                icon={<Repeat size={14} />}
                buttonSize="sm"
                buttonVariant="secondary"
                items={[
                  { key: "copy", label: t("toolbar.copyColumns"), icon: <Copy size={14} />, onSelect: actionBar.onCopyColumns, disabled: busy || actionBar.copyColumnsDisabled },
                  { key: "points", label: t("transferPoints"), icon: <Repeat size={14} />, onSelect: actionBar.onTransfer, disabled: busy },
                ]}
              />
            </CommandGroup>
          </div>
        )}

        {activeTab === "view" && (
          <div className="scoresheet-command-layout">
            <CommandGroup label={t("workspace.groups.table")}>
              {props.hasFilter && (
                <Button variant={props.isFilterOpen ? "muted-primary" : "secondary"} size="sm" icon={<Funnel size={14} />} onClick={props.onToggleFilter}>
                  {t("toolbar.filter")}
                </Button>
              )}
              {props.hiddenCount > 0 && (
                <ActionMenu
                  label={t("workspace.groups.table")}
                  icon={<Eye size={14} />}
                  buttonSize="sm"
                  buttonVariant="secondary"
                  items={[{ key: "unhide", label: t("toolbar.unhideAll", { count: props.hiddenCount }), icon: <Eye size={14} />, onSelect: props.onUnhideAll }]}
                />
              )}
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.insights")}>
              <ActionMenu
                label={t("workspace.groups.insights")}
                icon={<BarChart size={14} />}
                buttonSize="sm"
                buttonVariant={props.isStatsOpen ? "muted-primary" : "secondary"}
                items={[
                  { key: "stats", label: t("statsTab"), icon: <BarChart size={14} />, onSelect: props.onToggleStats },
                  { key: "history", label: t("changeLog"), icon: <History size={14} />, onSelect: actionBar.onHistory, disabled: busy },
                ]}
              />
            </CommandGroup>
            <CommandGroup label={t("workspace.groups.safety")}>
              <Button variant={props.isLocked ? "outline-danger" : "secondary"} size="sm" icon={props.isLocked ? <Unlock size={14} /> : <Lock size={14} />} onClick={props.onLockToggle}>
                {props.isLocked ? t("unlock") : t("lock")}
              </Button>
              <ActionMenu
                label={t("workspace.groups.safety")}
                icon={<SlidersHorizontal size={14} />}
                buttonSize="sm"
                buttonVariant="secondary"
                items={[{
                  key: "deletion",
                  label: actionBar.deleteEnabled ? t("advancedMenu.disableDeletion") : t("advancedMenu.enableDeletion"),
                  icon: actionBar.deleteEnabled ? <Shield size={14} /> : <Trash size={14} />,
                  onSelect: actionBar.onToggleDeleteEnabled,
                  disabled: busy,
                  danger: actionBar.deleteEnabled,
                }]}
              />
            </CommandGroup>
          </div>
        )}
      </div>
    </div>
  );
}
