import type { ReactNode } from "react";
import { Check, CheckSquare, EmptyState, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { TodoSummaryDto } from "../models/TodoDto";
import { TodoAddForm } from "./TodoAddForm";
import { TodoItem } from "./TodoItem";

interface TodoListProps {
  todos: TodoSummaryDto[];
  loading?: boolean;
  onCreate: (content: string) => void;
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

/** What is open, with a line for a new task, and beside it what is finished. */
export function TodoList({ todos, loading = false, onCreate, onToggle, onUpdate, onDelete }: TodoListProps) {
  const { t } = useNamespace("misc");
  const pending = todos.filter((todo) => !todo.is_done);
  const done = todos.filter((todo) => todo.is_done);
  const rows = (items: TodoSummaryDto[]) => (
    <ul>
      {items.map((todo) => (
        <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
      ))}
    </ul>
  );
  const empty = (icon: ReactNode, title: string, body: string) => (
    <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={icon} title={title} description={body} />
  );

  return (
    <div data-help="list" className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title={t("todos.pending")} icon={<CheckSquare size={17} />} count={pending.length}>
        <TodoAddForm onCreate={onCreate} />
        {loading ? (
          <PageLoadingState size="compact" />
        ) : pending.length === 0 ? empty(<CheckSquare />, t("todos.emptyTitle"), t("todos.emptyBody")) : rows(pending)}
      </Panel>
      <Panel title={t("todos.done")} icon={<Check size={17} />} count={done.length}>
        {loading ? (
          <PageLoadingState size="compact" />
        ) : done.length === 0 ? empty(<Check />, t("todos.doneEmptyTitle"), t("todos.doneEmptyBody")) : rows(done)}
      </Panel>
    </div>
  );
}
