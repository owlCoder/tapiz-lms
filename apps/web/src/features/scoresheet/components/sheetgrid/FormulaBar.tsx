import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FormulaIcon } from "@tapizlabs/ui";

interface FormulaBarProps {
  /** Address such as `C4`; empty when no cell is selected. */
  address: string;
  /** Whose cell it is, and in which column. */
  context: string;
  value: string;
  editable: boolean;
  numeric: boolean;
  onCommit: (value: string) => void;
}

/** The address of the selected cell and what is in it, editable in place. */
export function FormulaBar({ address, context, value, editable, numeric, onCommit }: FormulaBarProps) {
  const { t } = useTranslation("scoresheet");
  const [draft, setDraft] = useState<string | null>(null);
  const [seen, setSeen] = useState(address);
  if (seen !== address) {
    setSeen(address);
    setDraft(null);
  }

  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft);
    setDraft(null);
  };

  return (
    <div className="flex h-9 shrink-0 items-stretch border-b border-(--tapiz-card-border) bg-(--tapiz-bg-surface)">
      <output aria-label={t("excel.cellName")} className="flex w-16 shrink-0 items-center justify-center border-r border-(--tapiz-card-border) font-mono text-xs font-semibold text-txt-1">
        {address}
      </output>
      <span className="flex w-9 shrink-0 items-center justify-center border-r border-(--tapiz-card-border) text-txt-4" aria-hidden="true">
        <FormulaIcon size={14} />
      </span>
      {editable ? (
        <input
          aria-label={t("excel.cellValue")}
          inputMode={numeric ? "decimal" : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm text-txt-1 outline-none focus-visible:bg-(--tapiz-accent-soft)"
          value={draft ?? value}
          onChange={(event) => setDraft(numeric ? event.target.value.replace(",", ".").replace(/[^0-9.-]/g, "") : event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") { event.preventDefault(); commit(); }
            if (event.key === "Escape") setDraft(null);
          }}
        />
      ) : (
        <span className="flex min-w-0 flex-1 items-center truncate px-3 text-sm text-txt-1">{value}</span>
      )}
      <span className="hidden max-w-80 shrink-0 items-center truncate border-l border-(--tapiz-card-border) px-3 text-xs text-txt-3 md:flex">
        {context}
      </span>
    </div>
  );
}
