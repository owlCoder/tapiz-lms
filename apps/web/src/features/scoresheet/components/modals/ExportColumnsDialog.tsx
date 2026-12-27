import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { BaseModal, Button, Download, FieldLabel, Pdf, Switch, X } from "@tapizlabs/ui";
import { CheckMark } from "../../../../shared/components/ui/CheckMark";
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
    <BaseModal
      isOpen={isOpen}
      onClose={onCancel}
      title={t("exportDialog.title")}
      icon={<Pdf size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={loading}>{t("common.cancel")}</Button>
          <Button icon={<Download size={15} />} loading={loading} disabled={selected.size === 0} onClick={() => onConfirm([...selected], title, printFriendly)}>
            {t("exportDialog.confirm")}
          </Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        <p className="text-sm text-txt-3">{t("exportDialog.description")}</p>

        <div>
          <FieldLabel htmlFor="export-title">{t("exportDialog.titleLabel")}</FieldLabel>
          <input id="export-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("exportDialog.titlePlaceholder")} maxLength={200} className="input-field w-full" />
        </div>

        {/* Plain black-and-white layout with a signature line, for the paper archive. */}
        <Switch label={t("exportDialog.printFriendly")} checked={printFriendly} onChange={setPrintFriendly} />

        <div className="overflow-hidden rounded-xl border border-border">
          <button type="button" role="checkbox" aria-checked={allChecked} onClick={toggleAll} className="flex w-full cursor-pointer items-center gap-3 bg-(--tapiz-bg-surface-muted) px-3 py-2.5 text-left">
            <CheckMark checked={allChecked} />
            <span className="flex-1 text-sm font-semibold text-txt-1">{t("exportDialog.selectAll")}</span>
            <span className="font-mono text-xs text-txt-3">{selected.size} / {allIds.length}</span>
          </button>
          <ul>
            {visibleCols.map((col) => {
              const checked = selected.has(String(col.id));
              return (
                <li key={col.id} className="border-t border-border">
                  <button type="button" role="checkbox" aria-checked={checked} onClick={() => toggle(String(col.id))} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left hover:bg-(--tapiz-bg-soft)">
                    <CheckMark checked={checked} />
                    <span className="min-w-0 flex-1 truncate text-sm text-txt-1">{col.name}</span>
                    {col.maxPoints != null && <span className="shrink-0 font-mono text-xs text-txt-3">/{col.maxPoints}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </BaseModal>
  );
}
