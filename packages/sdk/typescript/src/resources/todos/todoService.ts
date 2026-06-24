import apiClient from "../../client/apiClient";
import type { TodoSummaryDto, CreateTodoDto, UpdateTodoDto } from "../../contracts/todos/models/TodoDto";

export const todoService = {
  list: () =>
    apiClient.get<TodoSummaryDto[]>("/todos"),

  create: (dto: CreateTodoDto) =>
    apiClient.post<TodoSummaryDto>("/todos", dto),

  update: (id: number, dto: UpdateTodoDto) =>
    apiClient.patch<TodoSummaryDto>(`/todos/${id}`, dto),

  delete: (id: number) =>
    apiClient.delete(`/todos/${id}`),
};
