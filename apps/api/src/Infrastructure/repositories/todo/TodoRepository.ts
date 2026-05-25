import { eq, and, asc, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistantTodos } from "../../db/schema";
import { AssistantTodo } from "../../../Domain/models/AssistantTodo";
import type { ITodoRepository } from "../../../Domain/repositories/todo/ITodoRepository";
import type { CreateTodoDto, UpdateTodoDto } from "../../../Domain/dto/todos/TodoDto";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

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

  async listByAssistant(assistantId: number): Promise<Result<AssistantTodo[]>> {
    try {
      const rows = await this.db.select().from(assistantTodos)
        .where(eq(assistantTodos.assistant_id, assistantId))
        .orderBy(asc(assistantTodos.position), asc(assistantTodos.createdAt));
      return Ok(rows.map(r => this.map(r)));
    } catch {
      return Err("Greška pri učitavanju zadataka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreateTodoDto): Promise<Result<AssistantTodo>> {
    try {
      const [maxPos] = await this.db
        .select({ pos: sql<number>`COALESCE(MAX(position), -1)` })
        .from(assistantTodos)
        .where(eq(assistantTodos.assistant_id, assistantId));
      const position = (maxPos?.pos ?? -1) + 1;
      const [row] = await this.db.insert(assistantTodos)
        .values({ assistant_id: assistantId, content: dto.content, position })
        .returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri kreiranju zadatka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdateTodoDto): Promise<Result<AssistantTodo>> {
    try {
      const updates: Partial<typeof assistantTodos.$inferInsert> = { updatedAt: new Date() };
      if (dto.content !== undefined) updates.content = dto.content;
      if (dto.is_done !== undefined) updates.is_done = dto.is_done;
      if (dto.position !== undefined) updates.position = dto.position;
      const [row] = await this.db.update(assistantTodos)
        .set(updates)
        .where(and(eq(assistantTodos.id, id), eq(assistantTodos.assistant_id, assistantId)))
        .returning();
      if (!row) return Err("Zadatak nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri ažuriranju zadatka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    try {
      await this.db.delete(assistantTodos)
        .where(and(eq(assistantTodos.id, id), eq(assistantTodos.assistant_id, assistantId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju zadatka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
