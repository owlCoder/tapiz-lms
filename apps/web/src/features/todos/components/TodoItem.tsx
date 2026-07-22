import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Trash, Edit, Check, X } from "@tapizlabs/ui";
import { Button, ConfirmDialog } from "@tapizlabs/ui";
import type { TodoSummaryDto } from "../models/TodoDto";

interface Props {
  todo: TodoSummaryDto;
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

export function TodoItem({ todo, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useTranslation("misc");
  const [editing, setEditing]           = useState(false);
  const [draft, setDraft]               = useState(todo.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== todo.content) onUpdate(todo.id, trimmed);
    else setDraft(todo.content);
    setEditing(false);
  };

  const cancelEdit = () => {
    setDraft(todo.content);
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); commitEdit(); }
    if (e.key === "Escape") cancelEdit();
  };

  return (
    <>
      <div className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 px-4 py-3 shadow-sm transition-colors hover:border-primary-300/25 hover:bg-primary-300/6">
        <button
          onClick={() => onToggle(todo.id, !todo.is_done)}
          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
            todo.is_done
              ? "border-primary-300 bg-primary-300"
              : "border-border-hi bg-ink-100"
          }`}
          aria-label={todo.is_done ? t("todos.ariaToggleOn") : t("todos.ariaToggleOff")}
        >
          {todo.is_done && <Check size={11} className="text-black" />}
        </button>

        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                className="min-w-0 flex-1 rounded-md border border-primary-300/40 bg-ink-100 px-2 py-1 text-sm text-txt-1 outline-none"
              />
              <Button variant="primary" size="sm" icon={<Check size={10} />} onClick={commitEdit} />
              <Button variant="ghost" size="sm" icon={<X size={10} />} onClick={cancelEdit} />
            </div>
          ) : (
            <p
              className={`wrap-break-word text-sm leading-relaxed ${
                todo.is_done ? "text-txt-4 line-through" : "text-txt-1"
              }`}
              onDoubleClick={() => setEditing(true)}
            >
              {todo.content}
            </p>
          )}
        </div>

        {!editing && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => setEditing(true)}
              className="p-1.5 text-txt-4 transition-colors hover:text-txt-1"
              aria-label={t("todos.ariaEdit")}
            >
              <Edit size={13} />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="p-1.5 text-txt-4 transition-colors hover:text-error"
              aria-label={t("todos.ariaDelete")}
            >
              <Trash size={13} />
            </button>
          </div>
        )}
      </div>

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
    </>
  );
}
