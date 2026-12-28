import { StorageAdminApi } from "../generated/api/storage-admin-api";
import apiClient from "./apiClient";

// Keep each generated client in its own module so lazy routes do not share all APIs.
export const storageAdminApi = /* @__PURE__ */ new StorageAdminApi(undefined, "", apiClient);
