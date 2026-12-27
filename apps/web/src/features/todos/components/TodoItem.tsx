import { useState } from "react";
import { Button, Check, ConfirmDialog, Edit, Input, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { CheckMark } from "../../../shared/components/ui/CheckMark";
import type { TodoSummaryDto } from "../models/TodoDto";

interface TodoItemProps {
  todo: TodoSummaryDto;
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

export function TodoItem({ todo, onToggle, onUpdate, onDelete }: TodoItemProps) {
  const { t } = useNamespace("misc");
  const [draft, setDraft] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const toggleLabel = t(todo.is_done ? "todos.ariaToggleOn" : "todos.ariaToggleOff");

  const commit = () => {
    const trimmed = draft?.trim();
    if (trimmed && trimmed !== todo.content) onUpdate(todo.id, trimmed);
    setDraft(null);
  };

  return (
    <li className="flex min-h-14 items-center gap-2 border-t border-(--tapiz-card-border) py-1.5 pl-2 pr-2">
      <button type="button" role="checkbox" aria-checked={todo.is_done} aria-label={`${toggleLabel}: ${todo.content}`} onClick={() => onToggle(todo.id, !todo.is_done)} className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-ink-300">
        <CheckMark checked={todo.is_done} />
      </button>

      {draft === null ? (
        <>
          <p className={`min-w-0 flex-1 wrap-break-word text-sm leading-relaxed ${todo.is_done ? "text-txt-3 line-through" : "text-txt-1"}`} onDoubleClick={() => setDraft(todo.content)}>
            {todo.content}
          </p>
          <Button size="sm" variant="ghost" iconOnly icon={<Edit size={15} />} title={t("todos.ariaEdit")} aria-label={`${t("todos.ariaEdit")}: ${todo.content}`} onClick={() => setDraft(todo.content)} />
          <Button size="sm" variant="ghost" iconOnly icon={<Trash size={15} />} title={t("todos.ariaDelete")} aria-label={`${t("todos.ariaDelete")}: ${todo.content}`} onClick={() => setConfirmDelete(true)} />
        </>
      ) : (
        <>
          <Input
            autoFocus
            value={draft}
            aria-label={t("todos.ariaEdit")}
            className="min-w-0 flex-1"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit();
              if (event.key === "Escape") setDraft(null);
            }}
          />
          <Button size="sm" variant="primary" iconOnly icon={<Check size={15} />} title={t("todos.save")} aria-label={t("todos.save")} onClick={commit} />
          <Button size="sm" variant="ghost" iconOnly icon={<X size={15} />} title={t("todos.cancel")} aria-label={t("todos.cancel")} onClick={() => setDraft(null)} />
        </>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("todos.deleteTitle")}
          description={t("todos.deleteDesc", { content: todo.content })}
          confirmLabel={t("todos.ariaDelete")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => { onDelete(todo.id); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </li>
  );
}
