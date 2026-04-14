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
    const updated = [newVersion, ...existing].slice(0, 50); // keep max 50 versions
    localStorage.setItem(LS_KEY(sheetId), JSON.stringify(updated));
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { snapshot: _snap, ...summary } = newVersion;
    return summary;
  },

  list: (sheetId: number): import("../models/sheet/SheetVersion").SheetVersionSummary[] => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return localVersionStorage.getAll(sheetId).map(({ snapshot: _snap, ...s }) => s);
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