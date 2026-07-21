import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TodoSummaryDto } from "../models/TodoDto";
import { TodoItem } from "./TodoItem";
import { CheckSquare, Check } from "@tapizlabs/ui";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

type TodoTab = "pending" | "done";

interface Props {
  todos: TodoSummaryDto[];
  onToggle: (id: number, isDone: boolean) => void;
  onUpdate: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}

export function TodoList({ todos, onToggle, onUpdate, onDelete }: Props) {
  const { t } = useTranslation("misc");
  const [tab, setTab] = useState<TodoTab>("pending");
  const pending = todos.filter((todo) => !todo.is_done);
  const done = todos.filter((todo) => todo.is_done);

  if (todos.length === 0) {
    return (
      <div className="rounded-lg flex flex-col items-center justify-center gap-3 border border-border bg-ink-200 py-16 text-center">
        <CheckSquare size={32} className="text-txt-4 opacity-40" />
        <p className="text-sm text-txt-3">{t("todos.empty")}</p>
      </div>
    );
  }

  const activeList = tab === "pending" ? pending : done;

  return (
    <div className="flex flex-col gap-3">
      <SegmentedTabs<TodoTab>
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: "pending",
            label: t("todos.pending"),
            icon: <CheckSquare size={14} />,
            badge: pending.length > 0 ? pending.length : undefined,
          },
          {
            id: "done",
            label: t("todos.done"),
            icon: <Check size={14} />,
            badge: done.length > 0 ? done.length : undefined,
          },
        ]}
      />

      {activeList.length === 0 ? (
        <div className="rounded-lg flex flex-col items-center justify-center gap-2 border border-border bg-ink-200 py-10 text-center">
          <CheckSquare size={24} className="text-txt-4 opacity-40" />
          <p className="text-sm text-txt-3">
            {tab === "pending" ? t("todos.emptyPending") : t("todos.emptyDone")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {activeList.map((todo) => (
            <TodoItem key={todo.id} todo={todo} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
