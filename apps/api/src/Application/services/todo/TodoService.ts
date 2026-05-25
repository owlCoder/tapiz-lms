import type { ITodoRepository } from "../../../Domain/repositories/todo/ITodoRepository";
import type { ITodoService } from "../../../Domain/services/todo/ITodoService";
import type { AssistantTodo } from "../../../Domain/models/AssistantTodo";
import type { CreateTodoDto, UpdateTodoDto } from "../../../Domain/dto/todos/TodoDto";
import type { Result } from "../../../shared/result";

export class TodoService implements ITodoService {
  constructor(private readonly repo: ITodoRepository) {}

  list(assistantId: number): Promise<Result<AssistantTodo[]>> {
    return this.repo.listByAssistant(assistantId);
  }

  create(assistantId: number, dto: CreateTodoDto): Promise<Result<AssistantTodo>> {
    return this.repo.create(assistantId, dto);
  }

  update(id: number, assistantId: number, dto: UpdateTodoDto): Promise<Result<AssistantTodo>> {
    return this.repo.update(id, assistantId, dto);
  }

  delete(id: number, assistantId: number): Promise<Result<void>> {
    return this.repo.delete(id, assistantId);
  }
}
