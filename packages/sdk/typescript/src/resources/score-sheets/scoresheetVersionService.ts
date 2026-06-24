// API calls for listing and restoring score sheet versions.
// Versions are created automatically by the auto-versioning hook.
import { localVersionStorage } from "../../utils/scoresheetVersions";
import { SheetFull } from "../../shared/models/SheetFull";
import { SheetVersionSummary, SheetVersion } from "../../shared/models/SheetVersion";
import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";

export const sheetVersionService = {

  /** Called by the auto-versioning hook only — not exposed in the UI */
  save: async (sheetId: number, label: string, snapshot: SheetFull): Promise<SheetVersionSummary> => {
    try {
      const res = await apiClient.post<SheetVersionSummary>('/versions', { sheetId, label, snapshot });
      // Enforce 30-version limit on the server side by pruning oldest via local list if needed
      return res.data;
    } catch {
      return localVersionStorage.save(sheetId, label, snapshot);
    }
  },

  list: async (sheetId: number): Promise<SheetVersionSummary[]> => {
    try {
      const res = await apiClient.get<SheetVersionSummary[]>('/versions', { params: { sheetId } });
      return res.data.slice(0, getTapizSdkConfig().scoreSheets.maxVersions);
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
};
