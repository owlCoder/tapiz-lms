import { useState, type ReactNode } from "react";
import type { Column } from "../../../shared/models/Column";

export interface Confirm {
  title: string;
  description: string;
  onConfirm: () => void;
  icon?: ReactNode;
  danger?: boolean;
}

export function useSheetDialogState() {
  const [confirm, setConfirm]               = useState<Confirm | null>(null);
  const [exportingPdf, setExportingPdf]     = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [editingCol, setEditingCol]         = useState<Column | null>(null);
  const [showAddCol, setShowAddCol]         = useState(false);
  const [showNewSheet, setShowNewSheet]     = useState(false);
  const [showTransfer, setShowTransfer]     = useState(false);
  const [showHistory, setShowHistory]       = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);

  return {
    confirm, setConfirm,
    exportingPdf, setExportingPdf,
    exportingExcel, setExportingExcel,
    editingCol, setEditingCol,
    showAddCol, setShowAddCol,
    showNewSheet, setShowNewSheet,
    showTransfer, setShowTransfer,
    showHistory, setShowHistory,
    showExportDialog, setShowExportDialog,
  };
}
