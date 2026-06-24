import { todosApi } from "../../client/generatedApi";
import type { CreateTodoDto, UpdateTodoDto } from "../../contracts/todos/models/TodoDto";

/**
 * Delegates to the generated `TodosApi` client (`client/generatedApi.ts`) — RouteContract
 * Phase 4, see `apps/api/MIGRATIONPLAN.md`. Methods return the raw `AxiosResponse` promise
 * (not unwrapped) because existing `apps/web` consumers call `.then(r => r.data)` themselves;
 * public method names/signatures are unchanged so those consumers need no changes.
 */
export const todoService = {
  list: () => todosApi.todoList(),
  create: (dto: CreateTodoDto) => todosApi.todoCreate(dto),
  update: (id: number, dto: UpdateTodoDto) => todosApi.todoUpdate(id, dto),
  delete: (id: number) => todosApi.todoDelete(id),
};
