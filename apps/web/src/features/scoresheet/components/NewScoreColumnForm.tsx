import { useState } from "react";
import { useTranslation } from "react-i18next";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { Button, Check, Input, Select, X } from "@tapizlabs/ui";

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
    <div className="space-y-2.5 border-l-2 border-(--tapiz-selected-border) pl-4">
      {/*
        A select, not a row of buttons: sheet count is data. A subject with several sheets wrapped
        the buttons onto multiple lines inside an already narrow side panel.
      */}
      {sheets.length > 1 ? (
        <Select value={sheetId != null ? String(sheetId) : ""} onChange={(event) => setSheetId(Number(event.target.value))}>
          {sheets.map((sheet) => (
            <option key={sheet.id} value={sheet.id}>
              {sheet.name}
            </option>
          ))}
        </Select>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("quiz.columnName")}
        />
        <Input
          type="number"
          min={0}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          placeholder={t("quiz.columnMax")}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<Check size={13} />}
          disabled={!name.trim() || !sheetId}
          loading={creating}
          onClick={handleCreate}
        >
          {t("quiz.createColumn")}
        </Button>
        <Button size="sm" variant="ghost" icon={<X size={13} />} onClick={onCancel}>
          {t("quiz.cancel")}
        </Button>
      </div>
    </div>
  );
}
