import {
  BarChart, Copy, Edit, Eye, FileUpload, Funnel, History, Lock, Plus, Redo, Repeat, Save, Shield, Table, Trash, Undo, Unlock, UserPlus,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Ribbon } from "../../../../shared/components/ui/ribbon/Ribbon";
import { RibbonButton } from "../../../../shared/components/ui/ribbon/RibbonButton";
import { RibbonGroup } from "../../../../shared/components/ui/ribbon/RibbonGroup";
import { RibbonStack } from "../../../../shared/components/ui/ribbon/RibbonStack";
import { ExportDropdown } from "../sheet/ExportDropdown";
import type { ScoreSheetToolbarProps } from "./scoreSheetToolbar.types";

/** Every command of the sheet, in the groups a spreadsheet user looks for. */
export function ScoreSheetRibbon(props: ScoreSheetToolbarProps) {
  const { t } = useNamespace("scoresheet");
  const { actionBar, isLocked } = props;
  const busy = actionBar.exportingExcel || actionBar.exportingPdf;

  return (
    <div data-help="actions">
      <Ribbon label={t("toolbar.more")}>
        <RibbonGroup label={t("excel.group.edit")}>
          <RibbonStack>
            <RibbonButton size="small" icon={<Undo size={15} />} label={t("workspace.undo")} title={`${t("workspace.undo")} (Ctrl+Z)`} disabled={!props.canUndo || isLocked} onClick={props.onUndo} />
            <RibbonButton size="small" icon={<Redo size={15} />} label={t("workspace.redo")} title={`${t("workspace.redo")} (Ctrl+Y)`} disabled={!props.canRedo || isLocked} onClick={props.onRedo} />
          </RibbonStack>
          <RibbonButton icon={<Save size={18} />} label={t("workspace.saveNow")} disabled={isLocked} onClick={props.onSave} />
          <RibbonButton icon={<History size={18} />} label={t("changeLog")} disabled={busy} onClick={actionBar.onHistory} />
        </RibbonGroup>
        <RibbonGroup label={t("excel.group.table")}>
          <RibbonButton icon={<Table size={18} />} label={t("newSheet")} onClick={props.onNewSheet} />
          <RibbonStack>
            <RibbonButton size="small" icon={<Edit size={15} />} label={t("workspace.rename")} disabled={!props.onStartRename} onClick={() => props.onStartRename?.()} />
            <RibbonButton size="small" icon={isLocked ? <Unlock size={15} /> : <Lock size={15} />} label={isLocked ? t("unlock") : t("lock")} onClick={props.onLockToggle} />
          </RibbonStack>
        </RibbonGroup>
        <RibbonGroup label={t("excel.group.columns")}>
          <RibbonButton icon={<Plus size={18} />} label={t("toolbar.addCol")} disabled={props.isReadOnly} onClick={props.onAddCol} />
          <RibbonStack>
            <RibbonButton size="small" icon={<UserPlus size={15} />} label={t("excel.importStudents")} disabled={busy || actionBar.importStudentsDisabled} onClick={actionBar.onImportStudents} />
            <RibbonButton size="small" icon={<Copy size={15} />} label={t("toolbar.copyColumns")} disabled={busy || actionBar.copyColumnsDisabled} onClick={actionBar.onCopyColumns} />
          </RibbonStack>
          <RibbonStack>
            <RibbonButton size="small" icon={<FileUpload size={15} />} label={t("bulkImport.openButton")} disabled={busy || actionBar.bulkImportDisabled} onClick={actionBar.onBulkImport} />
            <RibbonButton size="small" icon={<Repeat size={15} />} label={t("transferPoints")} disabled={busy} onClick={actionBar.onTransfer} />
          </RibbonStack>
        </RibbonGroup>
        <RibbonGroup label={t("excel.group.data")}>
          <RibbonButton icon={<Funnel size={18} />} label={t("toolbar.filter")} active={props.filterActive} disabled={!props.hasFilter} onClick={props.onToggleFilter} />
          <RibbonButton icon={<BarChart size={18} />} label={t("statsTab")} onClick={props.onToggleStats} />
          {props.hiddenCount > 0 && (
            <RibbonButton icon={<Eye size={18} />} label={t("toolbar.unhideAll", { count: props.hiddenCount })} onClick={props.onUnhideAll} />
          )}
          <RibbonButton
            icon={actionBar.deleteEnabled ? <Shield size={18} /> : <Trash size={18} />}
            label={t("excel.deleteRows")}
            title={actionBar.deleteEnabled ? t("advancedMenu.disableDeletion") : t("advancedMenu.enableDeletion")}
            active={actionBar.deleteEnabled}
            disabled={busy}
            onClick={actionBar.onToggleDeleteEnabled}
          />
        </RibbonGroup>
        <RibbonGroup label={t("excel.group.export")}>
          <ExportDropdown
            onExcelExport={actionBar.onExcelExport}
            onPdfExport={actionBar.onPdfExport}
            exportingExcel={actionBar.exportingExcel}
            exportingPdf={actionBar.exportingPdf}
          />
        </RibbonGroup>
      </Ribbon>
    </div>
  );
}
