// LocalStorage-backed version snapshot storage for score sheets.
// Versions are created automatically; manual save/delete is not exposed.
import { z } from "zod";

const LS_KEY = (sheetId: number) => `sheet_versions_${sheetId}`;
const MAX_VERSIONS = 30;
const cache = new Map<number, LocalVersion[]>();

const localVersionSchema = z.object({
  id: z.number(),
  sheetId: z.number(),
  label: z.string(),
  createdAt: z.string(),
  createdByName: z.string(),
  snapshot: z.unknown(),
});

const localVersionsSchema = z.array(localVersionSchema).catch([]);

interface LocalVersion {
  id: number;
  sheetId: number;
  label: string;
  createdAt: string;
  createdByName: string;
  snapshot: import("../shared/models/SheetFull").SheetFull;
}

export const localVersionStorage = {
  getAll: (sheetId: number): LocalVersion[] => {
    const cached = cache.get(sheetId);
    if (cached) return cached;
    try {
      const parsed = localVersionsSchema.parse(JSON.parse(localStorage.getItem(LS_KEY(sheetId)) ?? "[]")) as LocalVersion[];
      cache.set(sheetId, parsed);
      return parsed;
    } catch {
      cache.set(sheetId, []);
      return [];
    }
  },

  save: (sheetId: number, label: string, snapshot: import("../shared/models/SheetFull").SheetFull): import("../shared/models/SheetVersion").SheetVersionSummary => {
    const existing = localVersionStorage.getAll(sheetId);
    const newVersion: LocalVersion = {
      id: Date.now(),
      sheetId,
      label,
      createdAt: new Date().toISOString(),
      createdByName: "Auto",
      snapshot,
    };
    // Keep newest MAX_VERSIONS, drop oldest first
    const updated = [newVersion, ...existing].slice(0, MAX_VERSIONS);
    cache.set(sheetId, updated);
    try {
      localStorage.setItem(LS_KEY(sheetId), JSON.stringify(updated));
    } catch {
      // Ignore quota errors; in-memory cache keeps current session usable.
    }

    const summary: import("../shared/models/SheetVersion").SheetVersionSummary = {
      id: newVersion.id,
      sheetId: newVersion.sheetId,
      label: newVersion.label,
      createdAt: newVersion.createdAt,
      createdByName: newVersion.createdByName,
    };
    return summary;
  },

  list: (sheetId: number): import("../shared/models/SheetVersion").SheetVersionSummary[] => {
    return localVersionStorage.getAll(sheetId).map((v) => ({
      id: v.id,
      sheetId: v.sheetId,
      label: v.label,
      createdAt: v.createdAt,
      createdByName: v.createdByName,
    }));
  },

  getSnapshot: (sheetId: number, versionId: number): import("../shared/models/SheetFull").SheetFull => {
    const v = localVersionStorage.getAll(sheetId).find(x => x.id === versionId);
    if (!v) throw new Error("Verzija nije pronađena");
    return v.snapshot;
  },

  // Internal use only — exposed for restore, not manual delete
  _delete: (sheetId: number, versionId: number): void => {
    const updated = localVersionStorage.getAll(sheetId).filter(x => x.id !== versionId);
    cache.set(sheetId, updated);
    try {
      localStorage.setItem(LS_KEY(sheetId), JSON.stringify(updated));
    } catch {
      // Ignore quota errors; in-memory cache keeps current session usable.
    }
  },
};
