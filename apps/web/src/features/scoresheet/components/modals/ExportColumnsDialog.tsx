import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Button, SidePanel } from "@tapizlabs/ui";
import { Pdf, X, Download } from "@tapizlabs/ui";
import { Column } from "../../../../shared/models/Column";

interface ExportColumnsDialogProps {
  isOpen: boolean;
  columns: Column[];
  defaultTitle: string;
  loading: boolean;
  onConfirm: (selectedIds: string[], title: string, printFriendly: boolean) => void;
  onCancel: () => void;
}

export function ExportColumnsDialog({ isOpen, columns, defaultTitle, loading, onConfirm, onCancel }: ExportColumnsDialogProps) {
  const { t } = useNamespace("scoresheet");

  const visibleCols = columns.filter((c) => !c.isHidden);
  const allIds = visibleCols.map((c) => String(c.id));

  const [title, setTitle] = useState(defaultTitle);
  const [selected, setSelected] = useState<Set<string>>(new Set(allIds));
  const [printFriendly, setPrintFriendly] = useState(false);
  // Reset selection + title when the panel opens (stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) { setTitle(defaultTitle); setSelected(new Set(allIds)); setPrintFriendly(false); }
  }

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });

  const allChecked = selected.size === allIds.length;
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allIds));

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={t("exportDialog.title")}
      icon={<Pdf size={18} className="text-txt-3" />}
      closeLabel={t("common.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            icon={<Download size={13} />}
            loading={loading}
            disabled={selected.size === 0}
            onClick={() => onConfirm([...selected], title, printFriendly)}
          >
            {t("exportDialog.confirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={13} />} onClick={onCancel} disabled={loading}>
            {t("common.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-xs text-txt-3">{t("exportDialog.description")}</p>

        {/* Title input - defaults to sheet name */}
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-txt-2">{t("exportDialog.titleLabel")}</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("exportDialog.titlePlaceholder")}
            maxLength={200}
            className="px-3 py-1.5 text-xs rounded border border-border bg-ink-100 text-txt-1 focus:outline-none focus:ring-2 focus:ring-primary-300"
          />
        </label>

        {/* Print-friendly toggle - plain black-and-white layout with a signature line, for physical archive/signing */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={printFriendly}
            onChange={(e) => setPrintFriendly(e.target.checked)}
            className="accent-primary-400"
          />
          <span className="text-xs font-semibold text-txt-2">{t("exportDialog.printFriendly")}</span>
        </label>

        {/* Select all toggle */}
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-border-hi">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={allChecked} onChange={toggleAll} className="accent-primary-400" />
            <span className="text-xs font-semibold text-txt-2">{t("exportDialog.selectAll")}</span>
          </label>
          <span className="text-xs text-txt-3">{selected.size} / {allIds.length}</span>
        </div>

        {/* Column list */}
        <div className="flex flex-col gap-1">
          {visibleCols.map((col) => (
            <label
              key={col.id}
              className={`flex items-center gap-2 cursor-pointer select-none px-2 py-1 rounded ${
                selected.has(String(col.id)) ? "bg-(--tapiz-selected-soft)" : ""
              }`}
            >
              <input
                type="checkbox"
                checked={selected.has(String(col.id))}
                onChange={() => toggle(String(col.id))}
                className="accent-primary-400 shrink-0"
              />
              <span className="text-xs truncate text-txt-1">{col.name}</span>
              {col.maxPoints != null && (
                <span className="ml-auto text-xs shrink-0 text-txt-3">{col.maxPoints} pt</span>
              )}
            </label>
          ))}
        </div>
      </div>
    </SidePanel>
  );
}

