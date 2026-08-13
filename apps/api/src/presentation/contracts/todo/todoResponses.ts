import { z } from "zod";

/** Mirrors `Domain/models/AssistantTodo.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const todoSchema = z.object({
  id: z.number().int(),
  assistant_id: z.number().int(),
  content: z.string(),
  is_done: z.boolean(),
  position: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const todoListResultSchema = z.array(todoSchema);

/** Mirrors `DELETE /todos/:id`'s `{ ok: true }` body. */
export const todoDeleteResultSchema = z.object({
  ok: z.literal(true),
});
