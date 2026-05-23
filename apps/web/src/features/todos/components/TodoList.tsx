import { useTranslation } from "react-i18next";
import type { TodoSummaryDto } from "../models/TodoDto";
import { TodoItem } from "./TodoItem";

interface Props {
  todos: TodoSummaryDto[];
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

export function TodoList({ todos, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useTranslation("misc");
  const pending = todos.filter((t) => !t.is_done);
  const done = todos.filter((t) => t.is_done);

  if (todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-10 h-10 rounded-full bg-ink-300 flex items-center justify-center mb-3">
          <span className="text-xl">✓</span>
        </div>
        <p className="text-sm text-txt-3">{t("todos.empty")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {pending.length > 0 && (
        <div>
          <div className="px-1 mb-1 text-[11px] font-semibold uppercase tracking-widest text-txt-4">
            {t("todos.pending", { count: pending.length })}
          </div>
          <div className="border border-border overflow-hidden">
            {pending.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={onToggle}
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}

      {done.length > 0 && (
        <div>
          <div className="px-1 mb-1 text-[11px] font-semibold uppercase tracking-widest text-txt-4">
            {t("todos.done", { count: done.length })}
          </div>
          <div className="border border-border overflow-hidden">
            {done.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={onToggle}
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
