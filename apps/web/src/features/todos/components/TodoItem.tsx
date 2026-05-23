import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Trash, Edit, Check, X } from "../../../shared/components/icons";
import type { TodoSummaryDto } from "../models/TodoDto";

interface Props {
  todo: TodoSummaryDto;
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

export function TodoItem({ todo, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useTranslation("misc");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) {
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }
  }, [editing]);

  const commitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== todo.content) {
      onUpdate(todo.id, trimmed);
    } else {
      setDraft(todo.content);
    }
    setEditing(false);
  };

  const cancelEdit = () => {
    setDraft(todo.content);
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commitEdit(); }
    if (e.key === "Escape") cancelEdit();
  };

  return (
    <div className="group flex items-start gap-3 px-4 py-3 border-b border-border last:border-b-0 bg-ink-200 hover:bg-ink-300 transition-colors">
      <button
        onClick={() => onToggle(todo.id, !todo.is_done)}
        className="mt-0.5 shrink-0 w-4 h-4 rounded border border-border bg-ink-100 flex items-center justify-center transition-colors hover:border-primary-300"
        style={todo.is_done ? { background: "var(--color-primary-300)", borderColor: "var(--color-primary-300)" } : undefined}
        aria-label={todo.is_done ? t("todos.ariaToggleOn") : t("todos.ariaToggleOff")}
      >
        {todo.is_done && <Check size={10} className="text-white" />}
      </button>

      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex flex-col gap-1.5">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              className="w-full resize-none rounded border border-primary-300 bg-ink-100 px-2 py-1 text-sm text-txt-1 focus:outline-none focus:ring-2 focus:ring-primary-300/40"
            />
            <div className="flex gap-1.5">
              <button
                onClick={commitEdit}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded bg-primary-300 text-white hover:opacity-90 transition-opacity"
              >
                <Check size={10} /> {t("todos.save")}
              </button>
              <button
                onClick={cancelEdit}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-border text-txt-3 hover:bg-ink-400 transition-colors"
              >
                <X size={10} /> {t("todos.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <p
            className="text-sm text-txt-1 whitespace-pre-wrap wrap-break-word leading-relaxed cursor-pointer"
            style={todo.is_done ? { opacity: 0.45, textDecoration: "line-through" } : undefined}
            onDoubleClick={() => setEditing(true)}
          >
            {todo.content}
          </p>
        )}
      </div>

      {!editing && (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => setEditing(true)}
            className="p-1 rounded text-txt-4 hover:text-txt-1 hover:bg-ink-400 transition-colors"
            aria-label={t("todos.ariaEdit")}
          >
            <Edit size={13} />
          </button>
          <button
            onClick={() => onDelete(todo.id)}
            className="p-1 rounded text-txt-4 hover:text-warn hover:bg-ink-400 transition-colors"
            aria-label={t("todos.ariaDelete")}
          >
            <Trash size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
