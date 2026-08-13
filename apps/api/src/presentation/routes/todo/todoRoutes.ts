import { Hono } from "hono";
import type { ITodoService } from "../../../Domain/services/todo/ITodoService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { createTodoContract, deleteTodoContract, listTodosContract, todoContractManifest, updateTodoContract } from "../../contracts/todo/todoContracts";
import { respond } from "../../contracts/respond";

export function createTodoRouter(todoService: ITodoService): Hono {
  const r = new Hono();

  mountContractRouter(r, todoContractManifest, {
    todoList: async (c) => {
      const result = await todoService.list(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listTodosContract, 200, result.value);
    },

    todoCreate: async (c, { body }) => {
      const result = await todoService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createTodoContract, 201, result.value);
    },

    todoUpdate: async (c, { body, params }) => {
      const result = await todoService.update(params.id, c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateTodoContract, 200, result.value);
    },

    todoDelete: async (c, { params }) => {
      const result = await todoService.delete(params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteTodoContract, 200, { ok: true });
    },
  });

  return r;
}
