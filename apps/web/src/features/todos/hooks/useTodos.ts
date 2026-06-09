import { useQuery, useQueryClient } from "@tanstack/react-query";
import { todoService } from "@tapizlabs/sdk/resources/todos/todoService";
import type { TodoSummaryDto } from "../models/TodoDto";

const TODO_QK = ["todos"] as const;

export function useTodos() {
  return useQuery({
    queryKey: TODO_QK,
    queryFn: () => todoService.list().then((r) => r.data),
    staleTime: 30 * 1000,
  });
}

export function useTodoMutations() {
  const qc = useQueryClient();

  const invalidate = () => qc.invalidateQueries({ queryKey: TODO_QK });

  const optimisticUpdate = (updater: (prev: TodoSummaryDto[]) => TodoSummaryDto[]) => {
    qc.setQueryData<TodoSummaryDto[]>(TODO_QK, (prev) =>
      prev ? updater(prev) : prev,
    );
  };

  const create = async (content: string) => {
    const res = await todoService.create({ content });
    optimisticUpdate((prev) => [...prev, res.data]);
  };

  const toggle = async (id: number, is_done: boolean) => {
    optimisticUpdate((prev) =>
      prev.map((t) => (t.id === id ? { ...t, is_done } : t)),
    );
    await todoService.update(id, { is_done: is_done });
    await invalidate();
  };

  const updateContent = async (id: number, content: string) => {
    await todoService.update(id, { content });
    optimisticUpdate((prev) =>
      prev.map((t) => (t.id === id ? { ...t, content } : t)),
    );
  };

  const remove = async (id: number) => {
    optimisticUpdate((prev) => prev.filter((t) => t.id !== id));
    await todoService.delete(id);
  };

  return { create, toggle, updateContent, remove };
}
