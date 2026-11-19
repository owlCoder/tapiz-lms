import { NewsApi } from "../generated/api/news-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const newsApi = /* @__PURE__ */ new NewsApi(undefined, "", apiClient);
