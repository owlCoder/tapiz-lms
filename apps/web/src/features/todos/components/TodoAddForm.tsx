import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "../../../shared/components/icons";

interface Props {
  onCreate: (content: string) => void;
}

export function TodoAddForm({ onCreate }: Props) {
  const { t } = useTranslation("misc");
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  return (
    <div className="flex gap-2 items-end">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("todos.placeholder")}
        rows={2}
        className="flex-1 resize-none rounded border border-border bg-ink-200 px-3 py-2 text-sm text-txt-1 placeholder:text-txt-4 focus:outline-none focus:ring-2 focus:ring-primary-300/40 focus:border-primary-300 transition-colors"
      />
      <button
        onClick={submit}
        disabled={!value.trim()}
        className="flex items-center gap-1.5 px-3 py-2 rounded bg-primary-300 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shrink-0"
      >
        <Plus size={14} /> {t("todos.add")}
      </button>
    </div>
  );
}
