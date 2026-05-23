import { useTranslation } from "react-i18next";
import type { TodoSummaryDto } from "../models/TodoDto";
import { TodoItem } from "./TodoItem";
import { CheckSquare } from "../../../shared/components/icons";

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
      <div className="card flex flex-col items-center justify-center py-16 text-center gap-3">
        <CheckSquare size={32} className="text-txt-4 opacity-40" />
        <p className="text-sm text-txt-3">{t("todos.empty")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {pending.length > 0 && (
        <div>
          <p className="kicker text-txt-4 mb-2">
            {t("todos.pending", { count: pending.length })}
          </p>
          <div className="border border-border overflow-hidden">
            {pending.map((todo) => (
              <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
            ))}
          </div>
        </div>
      )}

      {done.length > 0 && (
        <div>
          <p className="kicker text-txt-4 mb-2">
            {t("todos.done", { count: done.length })}
          </p>
          <div className="border border-border overflow-hidden">
            {done.map((todo) => (
              <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
