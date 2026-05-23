import type { Result } from "../../../shared/result";
import type { AssistantTodo } from "../../models/AssistantTodo";
import type { CreateTodoDto, UpdateTodoDto } from "../../dto/todos/TodoDto";

export interface ITodoRepository {
  listByAssistant(assistantId: number): Promise<Result<AssistantTodo[]>>;
  create(assistantId: number, dto: CreateTodoDto): Promise<Result<AssistantTodo>>;
  update(id: number, assistantId: number, dto: UpdateTodoDto): Promise<Result<AssistantTodo>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
}
