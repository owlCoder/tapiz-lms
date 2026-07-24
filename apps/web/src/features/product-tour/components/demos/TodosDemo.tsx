import { useState } from "react";
import { TodoList } from "../../../todos/components/TodoList";
import { TodoAddForm } from "../../../todos/components/TodoAddForm";
import { buildMockTodos } from "../../models/mockTodos";

export function TodosDemo() {
  const [todos, setTodos] = useState(buildMockTodos);

  return (
    <div className="flex flex-col gap-4">
      <TodoAddForm
        onCreate={(content) =>
          setTodos((prev) => [
            { id: Date.now(), content, is_done: false, position: prev.length, createdAt: new Date().toISOString() },
            ...prev,
          ])
        }
      />
      <TodoList
        todos={todos}
        onToggle={(id, isDone) => setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, is_done: isDone } : todo)))}
        onUpdate={(id, content) => setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, content } : todo)))}
        onDelete={(id) => setTodos((prev) => prev.filter((todo) => todo.id !== id))}
      />
    </div>
  );
}
