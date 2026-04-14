import { localVersionStorage } from "../helpers/scoresheetVersionHelper";
import { SheetFull } from "../models/sheet/SheetFull";
import { SheetVersionSummary, SheetVersion } from "../models/sheet/SheetVersion";
import apiClient from "./apiClient";

export const sheetVersionService = {
  // Save a named snapshot
  save: async (sheetId: number, label: string, snapshot: SheetFull): Promise<SheetVersionSummary> => {
    try {
      const res = await apiClient.post<SheetVersionSummary>('/versions', { sheetId, label, snapshot });
      return res.data;
    } catch {
      // LocalStorage fallback
      return localVersionStorage.save(sheetId, label, snapshot);
    }
  },

  // List all versions for a sheet
  list: async (sheetId: number): Promise<SheetVersionSummary[]> => {
    try {
      const res = await apiClient.get<SheetVersionSummary[]>('/versions', { params: { sheetId } });
      return res.data;
    } catch {
      return localVersionStorage.list(sheetId);
    }
  },

  // Get full snapshot by version ID
  getSnapshot: async (sheetId: number, versionId: number): Promise<SheetFull> => {
    try {
      const res = await apiClient.get<SheetVersion>(`/versions/${versionId}`);
      return res.data.snapshot;
    } catch {
      return localVersionStorage.getSnapshot(sheetId, versionId);
    }
  },

  // Delete a version
  delete: async (sheetId: number, versionId: number): Promise<void> => {
    try {
      await apiClient.delete(`/versions/${versionId}`);
    } catch {
      localVersionStorage.delete(sheetId, versionId);
    }
  },
};