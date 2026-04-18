// LocalStorage-backed version snapshot storage for score sheets.
const LS_KEY = (sheetId: number) => `sheet_versions_${sheetId}`;

interface LocalVersion {
  id: number;
  sheetId: number;
  label: string;
  createdAt: string;
  createdByName: string;
  snapshot: import("../models/sheet/SheetFull").SheetFull;
}

export const localVersionStorage = {
  getAll: (sheetId: number): LocalVersion[] => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY(sheetId)) ?? "[]");
    } catch { return []; }
  },

  save: (sheetId: number, label: string, snapshot: import("../models/sheet/SheetFull").SheetFull): import("../models/sheet/SheetVersion").SheetVersionSummary => {
    const existing = localVersionStorage.getAll(sheetId);
    const newVersion: LocalVersion = {
      id: Date.now(),
      sheetId,
      label,
      createdAt: new Date().toISOString(),
      createdByName: "Ti",
      snapshot,
    };
    const updated = [newVersion, ...existing].slice(0, 50);
    localStorage.setItem(LS_KEY(sheetId), JSON.stringify(updated));

    const summary: import("../models/sheet/SheetVersion").SheetVersionSummary = {
      id: newVersion.id,
      sheetId: newVersion.sheetId,
      label: newVersion.label,
      createdAt: newVersion.createdAt,
      createdByName: newVersion.createdByName,
    };
    return summary;
  },

  list: (sheetId: number): import("../models/sheet/SheetVersion").SheetVersionSummary[] => {

    return localVersionStorage.getAll(sheetId).map((v) => ({
      id: v.id,
      sheetId: v.sheetId,
      label: v.label,
      createdAt: v.createdAt,
      createdByName: v.createdByName,
    }));
  },

  getSnapshot: (sheetId: number, versionId: number): import("../models/sheet/SheetFull").SheetFull => {
    const v = localVersionStorage.getAll(sheetId).find(x => x.id === versionId);
    if (!v) throw new Error("Verzija nije pronađena");
    return v.snapshot;
  },

  delete: (sheetId: number, versionId: number): void => {
    const updated = localVersionStorage.getAll(sheetId).filter(x => x.id !== versionId);
    localStorage.setItem(LS_KEY(sheetId), JSON.stringify(updated));
  },
};