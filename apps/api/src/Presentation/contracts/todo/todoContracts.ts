import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { createTodoSchema, todoIdParamSchema, updateTodoSchema } from "../../schemas/todoSchemas";
import { todoDeleteResultSchema, todoListResultSchema, todoSchema } from "./todoResponses";

export const listTodosContract = defineContract({
  operationId: "todoList",
  tags: ["todos"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: todoListResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const createTodoContract = defineContract({
  operationId: "todoCreate",
  tags: ["todos"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createTodoSchema, contentType: "application/json" },
  responses: {
    201: { json: todoSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const updateTodoContract = defineContract({
  operationId: "todoUpdate",
  tags: ["todos"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateTodoSchema, contentType: "application/json", params: todoIdParamSchema },
  responses: {
    200: { json: todoSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteTodoContract = defineContract({
  operationId: "todoDelete",
  tags: ["todos"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: todoIdParamSchema },
  responses: {
    200: { json: todoDeleteResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const todoContractManifest = defineContractRouter({
  prefix: "/todos",
  routes: [listTodosContract, createTodoContract, updateTodoContract, deleteTodoContract],
});
