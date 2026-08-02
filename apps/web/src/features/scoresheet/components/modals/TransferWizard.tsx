// Step-by-step wizard for copying scores from one sheet into another.
import { useState, useMemo, useEffect, useRef } from "react";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { subjectService } from "../../../../features/subjects";
import { mapWithConcurrency } from "../../../../utils/concurrency";
import { ArrowRight, Check, Repeat, X } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { TransferStudentsStep } from "./TransferStudentsStep";
import { TransferSourceStep, type SheetOption } from "./TransferSourceStep";
import type { PreviewCell, StudentPickerRow } from "./TransferStudentsStep";

export function TransferWizard({ isOpen, sheet, onClose, onDone }: {
  isOpen: boolean; sheet: SheetFull; allSheets?: SheetSummary[]; onClose: () => void; onDone: () => void;
}) {
  const { t } = useNamespace("scoresheet");
  const [sourceId, setSourceId]       = useState<number | "">("");
  const [sourceSheet, setSourceSheet] = useState<SheetFull | null>(null);
  const [mapping, setMapping]         = useState<Record<number, number>>({});
  const [loading, setLoading]         = useState(false);
  const [loadingSrc, setLoadingSrc]   = useState(false);
  const [result, setResult]           = useState<{ transferred: number } | null>(null);
  const [step, setStep]               = useState<"source" | "students">("source");

  // All sheets across all subjects the assistant has access to
  const [allOptions, setAllOptions]   = useState<SheetOption[]>([]);
  const [loadingAll, setLoadingAll]   = useState(true);

  // Reset the wizard when the panel opens (stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setSourceId(""); setSourceSheet(null); setMapping({}); setResult(null); setStep("source");
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      setLoadingAll(true);
      try {
        const subjects = await subjectService.getMy().then(r => r.data);
        const lists = await mapWithConcurrency(subjects, 4, s =>
          scoreSheetService.list(s.id)
            .then(r => r.data.map(sh => ({ sheet: sh, subjectName: s.name, subjectCode: s.code })))
            .catch(() => [] as SheetOption[]),
        );
        const options = lists.flat().filter(o => o.sheet.id !== sheet.id);
        setAllOptions(options);
      } finally {
        setLoadingAll(false);
      }
    })();
  }, [sheet.id, isOpen]);

  const loadSourceRequestIdRef = useRef(0);
  const loadSource = async (id: number) => {
    const requestId = ++loadSourceRequestIdRef.current;
    setLoadingSrc(true);
    setMapping({});
    setStep("source");
    try {
      const r = await scoreSheetService.get(id);
      // Guard against an earlier, slower response landing after a later selection.
      if (requestId !== loadSourceRequestIdRef.current) return;
      setSourceSheet(r.data);
    } finally {
      if (requestId === loadSourceRequestIdRef.current) setLoadingSrc(false);
    }
  };

  const srcCols = sourceSheet?.columns.filter(c => c.type !== "text") ?? [];
  const tgtCols = sheet.columns.filter(c => c.type !== "text");

  // Active column mapping entries (sourceColId → targetColId, skip if 0/empty)
  const activeMapping = useMemo(
    () => Object.entries(mapping).filter(([, t]) => t).map(([s, t]) => ({ sourceColId: Number(s), targetColId: Number(t) })),
    [mapping],
  );

  // Full source columns (incl. text), for the per-student preview - unlike srcCols/tgtCols this
  // is not filtered, since text columns are shown for context even though they're never mapped.
  const previewColumns = useMemo(
    () => (sourceSheet?.columns ?? []).slice().sort((a, b) => a.position - b.position),
    [sourceSheet],
  );

  // Build student picker rows: students present in both source and target sheets
  const studentRows = useMemo<StudentPickerRow[]>(() => {
    if (!sourceSheet) return [];
    const tgtByStudent = new Map(sheet.rows.filter(r => r.studentId).map(r => [r.studentId!, r]));
    const targetColIds = new Set(activeMapping.map(m => m.targetColId));
    return sourceSheet.rows
      .filter(r => r.studentId && tgtByStudent.has(r.studentId))
      .map(r => {
        const tgtRow = tgtByStudent.get(r.studentId!)!;
        const hasExistingValue = targetColIds.size > 0
          ? [...targetColIds].some(cId => {
              const v = tgtRow.computedCells[cId];
              return v !== undefined && v !== "" && v !== "0";
            })
          : false;
        const preview = previewColumns
          .map(col => ({
            columnId: col.id,
            name: col.name,
            type: col.type,
            passThreshold: col.passThreshold,
            value: r.computedCells[col.id],
          }))
          .filter((p): p is PreviewCell => p.value !== undefined && p.value !== "" && p.value !== "0");
        return {
          studentId: r.studentId!,
          studentName: r.studentName,
          indexNumber: r.indexNumber,
          hasExistingValue,
          preview,
        };
      });
  }, [sourceSheet, sheet.rows, activeMapping, previewColumns]);

  // Selected student IDs state - default: all without existing values selected.
  // Reset selection whenever studentRows reference changes (source or mapping changed).
  const [prevStudentRows, setPrevStudentRows] = useState<StudentPickerRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  if (prevStudentRows !== studentRows) {
    setPrevStudentRows(studentRows);
    setSelectedIds(new Set(studentRows.filter(r => !r.hasExistingValue).map(r => r.studentId)));
  }

  const toggleStudent = (id: number) =>
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });

  const selectAll   = () => setSelectedIds(new Set(studentRows.map(r => r.studentId)));
  const deselectAll = () => setSelectedIds(new Set());

  const handleTransfer = async () => {
    if (!activeMapping.length || selectedIds.size === 0) return;
    setLoading(true);
    try {
      const r = await scoreSheetService.transfer(Number(sourceId), sheet.id, activeMapping, [...selectedIds]);
      setResult(r.data);
    } finally { setLoading(false); }
  };

  const footer = result ? null : step === "students" ? (
    <div className="flex gap-2">
      <Button
        variant="primary"
        fullWidth
        onClick={handleTransfer}
        disabled={selectedIds.size === 0}
        loading={loading}
        icon={<Repeat size={14} />}
      >
        {loading ? t("transfer.btnLoading") : t("transfer.btnLabel")}
      </Button>
      <Button
        variant="secondary"
        fullWidth
        onClick={() => setStep("source")}
        icon={<ArrowRight size={14} className="rotate-180" />}
      >
        {t("transfer.backBtn")}
      </Button>
    </div>
  ) : (
    <div className="flex gap-2">
      <Button
        variant="primary"
        fullWidth
        onClick={() => setStep("students")}
        disabled={!sourceId || activeMapping.length === 0}
        icon={<ArrowRight size={14} />}
      >
        {t("transfer.nextBtn")}
      </Button>
      <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
        {t("transfer.cancelBtn")}
      </Button>
    </div>
  );

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("transfer.title")}
      subtitle={t("transfer.subtitle")}
      icon={<Repeat size={18} className="text-primary-300" />}
      closeLabel={t("transfer.cancelBtn")}
      footer={footer}
    >
      {result ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-good/15 rounded-full flex items-center justify-center mx-auto mb-3">
            <Check size={28} className="text-good" />
          </div>
          <p className="text-lg font-semibold text-txt-1">{t("transfer.done")}</p>
          <p className="text-sm text-txt-2 mt-1">
            {t("transfer.transferredCount", { count: "" }).split("<bold>")[0]}
            <span className="font-bold text-good">{result.transferred}</span>
            {t("transfer.transferredCount", { count: "" }).split("</bold>")[1]}
          </p>
          <Button variant="primary" className="mt-4" onClick={() => { onDone(); onClose(); }} icon={<Check size={14} />}>
            {t("transfer.doneBtn")}
          </Button>
        </div>
      ) : step === "students" ? (
        <TransferStudentsStep
          studentRows={studentRows}
          selectedIds={selectedIds}
          onToggleStudent={toggleStudent}
          onSelectAll={selectAll}
          onDeselectAll={deselectAll}
        />
      ) : (
        <TransferSourceStep
          sourceId={sourceId}
          sourceSheet={sourceSheet}
          allOptions={allOptions}
          loadingAll={loadingAll}
          loadingSrc={loadingSrc}
          sourceColumns={srcCols}
          targetColumns={tgtCols}
          mapping={mapping}
          onSourceChange={id => { setSourceId(id); loadSource(id); }}
          onMappingChange={(sourceColumnId, targetColumnId) =>
            setMapping(previous => ({ ...previous, [sourceColumnId]: targetColumnId }))
          }
        />
      )}
    </SidePanel>
  );
}
