import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { Button, Check, FormError, Input, Select, X } from "@tapizlabs/ui";
import { useApiError } from "../../../shared/hooks/useApiError";
import { qk } from "../../../shared/queryKeys";

interface Props {
  subjectId: number;
  sheets: { id: number; name: string }[];
  onCreated: (columnId: number) => void;
  onCancel: () => void;
}

export function NewScoreColumnForm({ subjectId, sheets, onCreated, onCancel }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const { resolveApiError } = useApiError();
  const [sheetId, setSheetId] = useState<number | null>(sheets[0]?.id ?? null);
  const [name, setName] = useState("");
  const [max, setMax] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!sheetId || !name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await scoreSheetService.addColumn(sheetId, name.trim(), "number", max ? parseFloat(max) : null);
      // The new column has to be in the list before it can be shown as chosen.
      await qc.invalidateQueries({ queryKey: qk.sheets(subjectId) });
      onCreated(res.data.id);
    } catch (failure) {
      setError(resolveApiError(failure, t("quiz.createColumnError")));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl bg-ink-300 p-3">
      <FormError message={error} />
      {/*
        A select, not a row of buttons: sheet count is data. A subject with several sheets wrapped
        the buttons onto multiple lines inside an already narrow panel.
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

      <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("quiz.columnName")}
          aria-label={t("quiz.columnName")}
        />
        <Input
          type="number"
          min={0}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          placeholder={t("quiz.columnMax")}
          aria-label={t("quiz.columnMax")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={onCancel}>
          {t("quiz.cancel")}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<Check size={15} />}
          disabled={!name.trim() || !sheetId}
          loading={creating}
          onClick={() => void handleCreate()}
        >
          {t("quiz.createColumn")}
        </Button>
      </div>
    </div>
  );
}
