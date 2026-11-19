import { FlashcardsApi } from "../generated/api/flashcards-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const flashcardsApi = /* @__PURE__ */ new FlashcardsApi(undefined, "", apiClient);
