import { useState } from "react";
import { createPortal } from "react-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Pdf, X, Download } from "../../../../shared/components/icons";
import { Column } from "../../../../shared/models/Column";

interface ExportColumnsDialogProps {
  columns: Column[];
  loading: boolean;
  onConfirm: (selectedIds: string[]) => void;
  onCancel: () => void;
}

export function ExportColumnsDialog({ columns, loading, onConfirm, onCancel }: ExportColumnsDialogProps) {
  const { t } = useNamespace("scoresheet");

  const visibleCols = columns.filter((c) => !c.isHidden);
  const allIds = visibleCols.map((c) => String(c.id));

  const [selected, setSelected] = useState<Set<string>>(new Set(allIds));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });

  const allChecked = selected.size === allIds.length;
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allIds));

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center px-4"
      style={{ background: "rgba(5,6,8,0.4)", backdropFilter: "blur(8px)" }}
    >
      <div
        className="relative w-full max-w-sm"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          animation: "var(--animate-scale-in)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-9 h-9 shrink-0"
              style={{
                background: "rgba(94,231,255,0.08)",
                border: "1px solid rgba(94,231,255,0.15)",
                color: "var(--color-primary-300)",
              }}
            >
              <Pdf size={16} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {t("exportDialog.title")}
            </p>
          </div>

          <p className="text-xs" style={{ color: "var(--color-txt-3)" }}>
            {t("exportDialog.description")}
          </p>

          {/* Select all toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none pb-1" style={{ borderBottom: "1px solid var(--color-border-hi)" }}>
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAll}
              className="accent-primary-400"
            />
            <span className="text-xs font-semibold" style={{ color: "var(--color-txt-2)" }}>
              {t("exportDialog.selectAll")}
            </span>
          </label>

          {/* Column list */}
          <div className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
            {visibleCols.map((col) => (
              <label
                key={col.id}
                className="flex items-center gap-2 cursor-pointer select-none px-2 py-1 rounded"
                style={{
                  background: selected.has(String(col.id)) ? "rgba(94,231,255,0.05)" : "transparent",
                }}
              >
                <input
                  type="checkbox"
                  checked={selected.has(String(col.id))}
                  onChange={() => toggle(String(col.id))}
                  className="accent-primary-400 shrink-0"
                />
                <span className="text-xs truncate" style={{ color: "var(--color-txt-1)" }}>
                  {col.name}
                </span>
                {col.maxPoints != null && (
                  <span className="ml-auto text-xs shrink-0" style={{ color: "var(--color-txt-3)" }}>
                    {col.maxPoints} pt
                  </span>
                )}
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: "var(--color-txt-3)" }}>
              {selected.size} / {allIds.length}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={onCancel} disabled={loading}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Download size={13} />}
                loading={loading}
                disabled={selected.size === 0}
                onClick={() => onConfirm([...selected])}
              >
                {t("exportDialog.confirm")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
