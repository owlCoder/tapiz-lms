import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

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
    <div className="flex flex-col sm:flex-row gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("todos.placeholder")}
        className="rounded-lg h-10 flex-1 px-3.5 text-sm bg-ink-200 border border-border text-txt-1 placeholder:text-txt-4 outline-none focus:border-primary-300/40 transition-colors"
      />
      <Button
        variant="primary"
        icon={<Plus size={14} />}
        onClick={submit}
        disabled={!value.trim()}
        className="w-full sm:w-auto justify-center h-10"
      >
        {t("todos.add")}
      </Button>
    </div>
  );
}

