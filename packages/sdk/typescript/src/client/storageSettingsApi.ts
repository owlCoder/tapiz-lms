import { StorageSettingsApi } from "../generated/api/storage-settings-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const storageSettingsApi = /* @__PURE__ */ new StorageSettingsApi(undefined, "", apiClient);
