import { useQuery, useQueryClient } from "@tanstack/react-query";
import { todoService } from "@tapizlabs/sdk/todos";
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
    const snapshot = qc.getQueryData<TodoSummaryDto[]>(TODO_QK);
    qc.setQueryData<TodoSummaryDto[]>(TODO_QK, (prev) =>
      prev ? updater(prev) : prev,
    );
    return snapshot;
  };

  const create = async (content: string) => {
    try {
      const res = await todoService.create({ content });
      optimisticUpdate((prev) => [...prev, res.data]);
    } finally {
      await invalidate();
    }
  };

  const toggle = async (id: number, is_done: boolean) => {
    const snapshot = optimisticUpdate((prev) =>
      prev.map((t) => (t.id === id ? { ...t, is_done } : t)),
    );
    try {
      await todoService.update(id, { is_done: is_done });
    } catch (err) {
      qc.setQueryData(TODO_QK, snapshot);
      throw err;
    } finally {
      await invalidate();
    }
  };

  const updateContent = async (id: number, content: string) => {
    const snapshot = optimisticUpdate((prev) =>
      prev.map((t) => (t.id === id ? { ...t, content } : t)),
    );
    try {
      await todoService.update(id, { content });
    } catch (err) {
      qc.setQueryData(TODO_QK, snapshot);
      throw err;
    } finally {
      await invalidate();
    }
  };

  const remove = async (id: number) => {
    const snapshot = optimisticUpdate((prev) => prev.filter((t) => t.id !== id));
    try {
      await todoService.delete(id);
    } catch (err) {
      qc.setQueryData(TODO_QK, snapshot);
      throw err;
    } finally {
      await invalidate();
    }
  };

  return { create, toggle, updateContent, remove };
}
