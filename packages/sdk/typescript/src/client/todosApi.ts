import { TodosApi } from "../generated/api/todos-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const todosApi = /* @__PURE__ */ new TodosApi(undefined, "", apiClient);
