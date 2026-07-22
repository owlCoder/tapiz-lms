import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Plus } from "@tapizlabs/ui";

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
    <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-ink-200/80 p-3 shadow-sm sm:flex-row">
      <Input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("todos.placeholder")}
        className="min-w-0 flex-1"
      />
      <Button
        variant="primary"
        icon={<Plus size={14} />}
        onClick={submit}
        disabled={!value.trim()}
        className="w-full justify-center sm:w-auto"
      >
        {t("todos.add")}
      </Button>
    </div>
  );
}
