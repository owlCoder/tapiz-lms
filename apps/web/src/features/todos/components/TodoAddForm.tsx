import { useState, type FormEvent } from "react";
import { Button, Input, Plus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

export function TodoAddForm({ onCreate }: { onCreate: (content: string) => void }) {
  const { t } = useNamespace("misc");
  const [value, setValue] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setValue("");
  };

  return (
    <form onSubmit={submit} className="flex gap-2 border-t border-(--tapiz-card-border) px-4 py-3">
      <Input value={value} onChange={(event) => setValue(event.target.value)} placeholder={t("todos.placeholder")} aria-label={t("todos.placeholder")} className="min-w-0 flex-1" />
      <Button type="submit" variant="primary" icon={<Plus size={15} />} disabled={!value.trim()}>{t("todos.add")}</Button>
    </form>
  );
}
