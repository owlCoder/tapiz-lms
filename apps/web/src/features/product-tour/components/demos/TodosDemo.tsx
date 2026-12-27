import { useState } from "react";
import { TodoList } from "../../../todos/components/TodoList";
import { buildMockTodos } from "../../models/mockTodos";

export function TodosDemo() {
  const [todos, setTodos] = useState(buildMockTodos);

  return (
    <TodoList
      todos={todos}
      onCreate={(content) =>
        setTodos((prev) => [{ id: Date.now(), content, is_done: false, position: prev.length, createdAt: new Date().toISOString() }, ...prev])
      }
      onToggle={(id, isDone) => setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, is_done: isDone } : todo)))}
      onUpdate={(id, content) => setTodos((prev) => prev.map((todo) => (todo.id === id ? { ...todo, content } : todo)))}
      onDelete={(id) => setTodos((prev) => prev.filter((todo) => todo.id !== id))}
    />
  );
}
