import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Trash, Edit, Check, X } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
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
    <div
      className="group flex items-center gap-3 px-4 py-3 border-b border-border last:border-b-0 transition-colors"
      style={{ background: "var(--color-ink-200)" }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "var(--color-ink-200)"}
    >
      {/* Checkbox */}
      <button
        onClick={() => onToggle(todo.id, !todo.is_done)}
        className="shrink-0 w-4 h-4 flex items-center justify-center border transition-colors"
        style={todo.is_done
          ? { background: "var(--color-primary-400)", borderColor: "var(--color-primary-400)" }
          : { background: "var(--color-ink-300)", borderColor: "var(--color-border-hi)" }
        }
        aria-label={todo.is_done ? t("todos.ariaToggleOn") : t("todos.ariaToggleOff")}
      >
        {todo.is_done && <Check size={10} style={{ color: "#000" }} />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 px-2 py-1 text-sm bg-ink-300 border border-primary-400 text-txt-1 focus:outline-none"
            />
            <Button variant="primary" size="sm" icon={<Check size={10} />} onClick={commitEdit}>
              {t("todos.save")}
            </Button>
            <Button variant="ghost" size="sm" icon={<X size={10} />} onClick={cancelEdit}>
              {t("todos.cancel")}
            </Button>
          </div>
        ) : (
          <p
            className="text-sm wrap-break-word leading-relaxed"
            style={{
              color: todo.is_done ? "var(--color-txt-4)" : "var(--color-txt-1)",
              textDecoration: todo.is_done ? "line-through" : undefined,
            }}
            onDoubleClick={() => setEditing(true)}
          >
            {todo.content}
          </p>
        )}
      </div>

      {/* Actions */}
      {!editing && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setEditing(true)}
            className="p-1.5 transition-colors"
            style={{ color: "var(--color-txt-4)" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
            aria-label={t("todos.ariaEdit")}
          >
            <Edit size={13} />
          </button>
          <button
            onClick={() => onDelete(todo.id)}
            className="p-1.5 transition-colors"
            style={{ color: "var(--color-txt-4)" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-danger, #f87171)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
            aria-label={t("todos.ariaDelete")}
          >
            <Trash size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
