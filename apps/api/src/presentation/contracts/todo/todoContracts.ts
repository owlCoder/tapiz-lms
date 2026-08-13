import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { createTodoSchema, todoIdParamSchema, updateTodoSchema } from "../../schemas/todo/todoSchemas";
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
  responses: withErrors({
    200: { json: todoListResultSchema },
  }, [401, 403, 500]),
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
  responses: withErrors({
    201: { json: todoSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: todoSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: todoDeleteResultSchema },
  }, [400, 401, 403, 500]),
});

export const todoContractManifest = defineContractRouter({
  prefix: "/todos",
  routes: [listTodosContract, createTodoContract, updateTodoContract, deleteTodoContract],
});
