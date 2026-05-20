import { useState } from "react";
import { useTranslation } from "react-i18next";
import { scoreSheetService } from "../../../../features/scoresheet/services/scoreSheetService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

const INPUT_STYLE = { background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" };

interface Props {
  sheets: { id: number; name: string }[];
  onCreated: (columnId: number) => void;
  onCancel: () => void;
}

export function NewScoreColumnForm({ sheets, onCreated, onCancel }: Props) {
  const { t } = useTranslation("knowledge");
  const [sheetId, setSheetId] = useState<number | null>(sheets[0]?.id ?? null);
  const [name, setName] = useState("");
  const [max, setMax] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!sheetId || !name.trim()) return;
    setCreating(true);
    try {
      const res = await scoreSheetService.addColumn(sheetId, name.trim(), "number", max ? parseFloat(max) : null);
      onCreated(res.data.id);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-2 pl-4" style={{ borderLeft: "2px solid rgba(94,231,255,0.3)" }}>
      <div className="flex gap-2 flex-wrap">
        {sheets.map(s => (
          <button
            key={s.id}
            type="button"
            className="px-2 py-0.5 text-xs"
            style={{
              background: sheetId === s.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
              border: `1px solid ${sheetId === s.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
              color: sheetId === s.id ? "var(--color-primary-300)" : "var(--color-txt-3)",
            }}
            onClick={() => setSheetId(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={t("quiz.columnName")}
          className="flex-1 px-2 py-1 text-xs outline-none"
          style={INPUT_STYLE}
        />
        <input
          type="number"
          min={0}
          value={max}
          onChange={e => setMax(e.target.value)}
          placeholder={t("quiz.columnMax")}
          className="w-20 px-2 py-1 text-xs outline-none"
          style={INPUT_STYLE}
        />
        <Button size="xs" icon={<Icon.Check size={11} />} disabled={!name.trim() || !sheetId} loading={creating} onClick={handleCreate}>
          {t("quiz.createColumn")}
        </Button>
        <Button size="xs" variant="ghost" icon={<Icon.X size={11} />} onClick={onCancel}>
          {t("quiz.cancel")}
        </Button>
      </div>
    </div>
  );
}
