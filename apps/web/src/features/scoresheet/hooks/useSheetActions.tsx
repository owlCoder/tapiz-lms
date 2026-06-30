import type { SheetFull } from "../../../shared/models/SheetFull";
import { useSheetDialogState } from "./useSheetDialogState";
import { useSheetMutations } from "./useSheetMutations";

export function useSheetActions(
  activeSheetId: number | null,
  subjectId: number | null,
  sheet: SheetFull | null,
  setActiveSheetId: (id: number | null) => void,
) {
  const dialogState = useSheetDialogState();
  const mutations = useSheetMutations({
    activeSheetId,
    subjectId,
    sheet,
    setActiveSheetId,
    setConfirm: dialogState.setConfirm,
    setEditingCol: dialogState.setEditingCol,
    setShowAddCol: dialogState.setShowAddCol,
    setShowNewSheet: dialogState.setShowNewSheet,
    setExportingPdf: dialogState.setExportingPdf,
    setExportingExcel: dialogState.setExportingExcel,
    setShowExportDialog: dialogState.setShowExportDialog,
  });

  return {
    ...dialogState,
    ...mutations,
  };
}
