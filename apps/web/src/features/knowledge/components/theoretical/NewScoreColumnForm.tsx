import { useState } from "react";
import { useTranslation } from "react-i18next";
import { scoreSheetService } from "../../../../features/scoresheet";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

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
    <div className="space-y-3 border-l-2 border-primary-300/30 pl-4">
      <div className="flex flex-wrap gap-2">
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`px-2 py-0.5 text-xs ${
              sheetId === s.id
                ? "border border-primary-300 bg-primary-300/10 text-primary-300"
                : "border border-border-hi bg-ink-400 text-txt-3"
            }`}
            onClick={() => setSheetId(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_84px] gap-2">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("quiz.columnName")}
          className="rounded-sm w-full border border-border-hi bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none"
        />
        <input
          type="number"
          min={0}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          placeholder={t("quiz.columnMax")}
          className="rounded-sm w-full border border-border-hi bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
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

