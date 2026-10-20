import { eq, and, asc, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistantTodos } from "../../db/schema";
import { AssistantTodo } from "../../../Domain/models/AssistantTodo";
import type { ITodoRepository } from "../../../Domain/repositories/todo/ITodoRepository";
import type { CreateTodoDto, UpdateTodoDto } from "../../../Domain/dto/todos/TodoDto";
import { type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class TodoRepository implements ITodoRepository {
  constructor(private readonly db: Db) {}

  private map(row: typeof assistantTodos.$inferSelect): AssistantTodo {
    return Object.assign(new AssistantTodo(), {
      id: row.id,
      assistant_id: row.assistant_id,
      content: row.content,
      is_done: row.is_done,
      position: row.position,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  listByAssistant(assistantId: number): Promise<Result<AssistantTodo[]>> {
    return repoTry("TodoRepository.listByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(assistantTodos)
        .where(eq(assistantTodos.assistant_id, assistantId))
        .orderBy(asc(assistantTodos.position), asc(assistantTodos.createdAt));
      return rows.map(r => this.map(r));
    });
  }

  create(assistantId: number, dto: CreateTodoDto): Promise<Result<AssistantTodo>> {
    return repoTry("TodoRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const [maxPos] = await this.db
        .select({ pos: sql<number>`COALESCE(MAX(position), -1)` })
        .from(assistantTodos)
        .where(eq(assistantTodos.assistant_id, assistantId));
      const position = (maxPos?.pos ?? -1) + 1;
      const row = await insertAndReturn(this.db, assistantTodos, { assistant_id: assistantId, content: dto.content, position });
      return this.map(row);
    });
  }

  update(id: number, assistantId: number, dto: UpdateTodoDto): Promise<Result<AssistantTodo>> {
    return repoTry("TodoRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof assistantTodos.$inferInsert> = { updatedAt: new Date() };
      if (dto.content !== undefined) updates.content = dto.content;
      if (dto.is_done !== undefined) updates.is_done = dto.is_done;
      if (dto.position !== undefined) updates.position = dto.position;
      const [row] = await updateAndReturn(this.db, assistantTodos, updates, and(eq(assistantTodos.id, id), eq(assistantTodos.assistant_id, assistantId))!);
      if (!row) return ErrCode(MessageCode.TASK_NOT_FOUND);
      return this.map(row);
    });
  }

  delete(id: number, assistantId: number): Promise<Result<void>> {
    return repoTry("TodoRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(assistantTodos)
        .where(and(eq(assistantTodos.id, id), eq(assistantTodos.assistant_id, assistantId)));
      return;
    });
  }
}
