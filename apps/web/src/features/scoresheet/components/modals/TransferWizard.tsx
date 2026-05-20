// Step-by-step wizard for copying scores from one sheet into another.
import { useState, useEffect } from "react";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { scoreSheetService } from "../../services/scoreSheetService";
import { subjectService } from "../../../../features/subjects/services/subjectService";
import { X, Check, ArrowRight, Repeat } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { BaseModal } from "../../../../shared/components/ui/modals/BaseModal";
import { useNamespace } from "../../../../i18n/useNamespace";

interface SheetOption {
  sheet: SheetSummary;
  subjectName: string;
  subjectCode: string;
}

export function TransferWizard({ sheet, onClose, onDone }: {
  sheet: SheetFull; allSheets?: SheetSummary[]; onClose: () => void; onDone: () => void;
}) {
  const { t } = useNamespace("scoresheet");
  const [sourceId, setSourceId]       = useState<number | "">("");
  const [sourceSheet, setSourceSheet] = useState<SheetFull | null>(null);
  const [mapping, setMapping]         = useState<Record<number, number>>({});
  const [loading, setLoading]         = useState(false);
  const [loadingSrc, setLoadingSrc]   = useState(false);
  const [result, setResult]           = useState<{ transferred: number } | null>(null);

  // All sheets across all subjects the assistant has access to
  const [allOptions, setAllOptions]   = useState<SheetOption[]>([]);
  const [loadingAll, setLoadingAll]   = useState(true);

  useEffect(() => {
    (async () => {
      setLoadingAll(true);
      try {
        const subjects = await subjectService.getMy().then(r => r.data);
        const lists = await Promise.all(
          subjects.map(s =>
            scoreSheetService.list(s.id)
              .then(r => r.data.map(sh => ({ sheet: sh, subjectName: s.name, subjectCode: s.code })))
              .catch(() => [] as SheetOption[]),
          ),
        );
        // Flatten and exclude the current target sheet
        const options = lists.flat().filter(o => o.sheet.id !== sheet.id);
        setAllOptions(options);
      } finally {
        setLoadingAll(false);
      }
    })();
  }, [sheet.id]);

  const loadSource = async (id: number) => {
    setLoadingSrc(true);
    try { const r = await scoreSheetService.get(id); setSourceSheet(r.data); setMapping({}); }
    finally { setLoadingSrc(false); }
  };

  const srcCols = sourceSheet?.columns.filter(c => c.type !== "text") ?? [];
  const tgtCols = sheet.columns.filter(c => c.type !== "text");

  const handleTransfer = async () => {
    const cm = Object.entries(mapping).filter(([,t]) => t).map(([s,t]) => ({ sourceColId: Number(s), targetColId: Number(t) }));
    if (!cm.length) return;
    setLoading(true);
    try {
      const r = await scoreSheetService.transfer(Number(sourceId), sheet.id, cm);
      setResult(r.data);
    } finally { setLoading(false); }
  };


  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("transfer.title")}
      subtitle={t("transfer.subtitle")}
      icon={<Repeat size={18} className="text-primary-600" />}
      xShown
    >
      {result ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Check size={28} className="text-green-600" />
          </div>
          <p className="text-lg font-semibold text-gray-900">{t("transfer.done")}</p>
          <p className="text-sm text-gray-500 mt-1">
            {t("transfer.transferredCount", { count: "" }).split("<bold>")[0]}
            <span className="font-bold text-emerald-600">{result.transferred}</span>
            {t("transfer.transferredCount", { count: "" }).split("</bold>")[1]}
          </p>
          <Button variant="primary" className="mt-4" onClick={() => { onDone(); onClose(); }} icon={<Check size={14} />}>
            {t("transfer.doneBtn")}
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">{t("transfer.sourceLabel")}</label>
            {loadingAll ? (
              <Skeleton className="h-9 w-full rounded-lg" />
            ) : (
              <select
                className="input-field"
                value={sourceId}
                onChange={e => { setSourceId(Number(e.target.value)); loadSource(Number(e.target.value)); }}
              >
                <option value="">{t("transfer.selectSource")}</option>
                {allOptions.map(o => (
                  <option key={o.sheet.id} value={o.sheet.id}>
                    [{o.subjectCode}] {o.subjectName} — {o.sheet.name} ({o.sheet.academicYear})
                  </option>
                ))}
              </select>
            )}
          </div>

          {loadingSrc && (
            <div className="space-y-2 py-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-8 flex-1 rounded-lg" />
                  <Skeleton className="h-4 w-6" />
                  <Skeleton className="h-8 flex-1 rounded-lg" />
                </div>
              ))}
            </div>
          )}

          {sourceSheet && !loadingSrc && (
            <div>
              <p className="text-xs font-medium text-gray-600 mb-2">{t("transfer.mappingLabel")}</p>
              {srcCols.length === 0 && <p className="text-xs text-gray-400">{t("transfer.noNumericCols")}</p>}
              <div className="space-y-2">
                {srcCols.map(sc => (
                  <div key={sc.id} className="flex items-center gap-3">
                    <div className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1.5 truncate">{sc.name}</div>
                    <ArrowRight size={16} className="text-gray-400 shrink-0" />
                    <select
                      className="flex-1 input-field text-xs py-1.5"
                      value={mapping[sc.id] ?? ""}
                      onChange={e => setMapping(p => ({ ...p, [sc.id]: Number(e.target.value) }))}
                    >
                      <option value="">{t("transfer.skipCol")}</option>
                      {tgtCols.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={handleTransfer}
              disabled={!sourceId || !Object.values(mapping).filter(Boolean).length}
              loading={loading}
              icon={<Repeat size={14} />}
            >
              {loading ? t("transfer.btnLoading") : t("transfer.btnLabel")}
            </Button>
            <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
              {t("transfer.cancelBtn")}
            </Button>
          </div>
        </div>
      )}
    </BaseModal>
  );
}
