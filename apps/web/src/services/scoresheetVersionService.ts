// API calls for saving, listing, and restoring score sheet versions.
import { localVersionStorage } from "../utils/scoresheetVersions";
import { SheetFull } from "../models/sheet/SheetFull";
import { SheetVersionSummary, SheetVersion } from "../models/sheet/SheetVersion";
import apiClient from "./apiClient";

export const sheetVersionService = {

  save: async (sheetId: number, label: string, snapshot: SheetFull): Promise<SheetVersionSummary> => {
    try {
      const res = await apiClient.post<SheetVersionSummary>('/versions', { sheetId, label, snapshot });
      return res.data;
    } catch {

      return localVersionStorage.save(sheetId, label, snapshot);
    }
  },

  list: async (sheetId: number): Promise<SheetVersionSummary[]> => {
    try {
      const res = await apiClient.get<SheetVersionSummary[]>('/versions', { params: { sheetId } });
      return res.data;
    } catch {
      return localVersionStorage.list(sheetId);
    }
  },

  getSnapshot: async (sheetId: number, versionId: number): Promise<SheetFull> => {
    try {
      const res = await apiClient.get<SheetVersion>(`/versions/${versionId}`);
      return res.data.snapshot;
    } catch {
      return localVersionStorage.getSnapshot(sheetId, versionId);
    }
  },

  delete: async (sheetId: number, versionId: number): Promise<void> => {
    try {
      await apiClient.delete(`/versions/${versionId}`);
    } catch {
      localVersionStorage.delete(sheetId, versionId);
    }
  },
};
