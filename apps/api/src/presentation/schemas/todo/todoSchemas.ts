import { z } from "zod";

const id = z.coerce.number().int().positive();

export const createTodoSchema = z.object({
  content: z.string().min(1),
});

export const updateTodoSchema = z.object({
  content:  z.string().min(1).optional(),
  is_done:  z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});

export const todoIdParamSchema = z.object({
  id,
});
