// src/Database/repositories/SheetVersionRepository.ts
import { DataSource, Repository } from "typeorm";
import { Result, Ok, Err } from "../../core/Result";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Assistant } from "../../Domain/models/Assistant";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import { SheetVersion } from "../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository as ISheetVersionBaseRepository } from "../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";
import { computePatch, applyPatch } from "../../helpers/scoresheet/JsonPatchHelper";
import type { Operation } from 'fast-json-patch';

export class SheetVersionBaseRepository implements ISheetVersionBaseRepository {
  private readonly repo: Repository<SheetVersion>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(SheetVersion);
  }

  // Helper to get the latest version entity (without reconstructing)
  private async getLatestVersionEntity(sheetId: number): Promise<SheetVersion | null> {
    const versions = await this.repo.find({
      where: { sheet: { id: sheetId } },
      order: { createdAt: 'DESC' },
      take: 1,
    });
    return versions.length ? versions[0] : null;
  }

  // Reconstruct full snapshot for a given version (if it's a patch, apply patches recursively)
  private async reconstructFullSnapshot(version: SheetVersion): Promise<object> {
    if (version.isFullSnapshot) {
      return version.snapshot as object;
    }
    if (!version.parentVersionId) {
      // Fallback: treat as full snapshot (should not happen)
      return version.snapshot as object;
    }
    const parent = await this.repo.findOne({ where: { id: version.parentVersionId } });
    if (!parent) {
      throw new Error('Parent version not found');
    }
    const parentFull = await this.reconstructFullSnapshot(parent);
    const patch = version.snapshot as Operation[];
    return applyPatch(parentFull, patch);
  }

  async save(data: { sheetId: number; assistantId: number; label: string; snapshot: object }): Promise<Result<SheetVersion>> {
    try {
      const latest = await this.getLatestVersionEntity(data.sheetId);
      let parentVersionId: number | undefined;
      let isFullSnapshot = true;
      let storedSnapshot: object | Operation[] = data.snapshot;

      if (latest) {
        // Compute patch from latest full snapshot (we need full snapshot of latest)
        const latestFull = await this.reconstructFullSnapshot(latest);
        const patch = computePatch(latestFull, data.snapshot);
        if (patch.length === 0) {
          // No changes – store empty patch
          storedSnapshot = [];
        } else {
          storedSnapshot = patch;
        }
        parentVersionId = latest.id;
        isFullSnapshot = false;
      }

      const version = this.repo.create({
        label: data.label,
        snapshot: storedSnapshot,
        isFullSnapshot,
        parentVersionId,
        sheet: { id: data.sheetId } as ScoreSheet,
        assistant: { id: data.assistantId } as Assistant,
      });
      const saved = await this.repo.save(version);
      // After saving, reconstruct full snapshot for the returned entity
      const fullSnapshot = await this.reconstructFullSnapshot(saved);
      saved.snapshot = fullSnapshot;
      // Populate createdByName so the response DTO matches frontend expectations
      const a = saved.assistant as any;
      if (a && (a.firstName || a.lastName)) {
        (saved as any).createdByName = `${a.firstName ?? ""} ${a.lastName ?? ""}`.trim();
      }
      return Ok(saved);
    } catch {
      return Err("Greška pri čuvanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listBySheet(sheetId: number): Promise<Result<SheetVersion[]>> {
    try {
      const versions = await this.repo.find({
        where: { sheet: { id: sheetId } },
        order: { createdAt: "DESC" },
        relations: ["sheet", "assistant"],
      });
      // For list view we do NOT reconstruct snapshots (expensive) –
      // callers that need the full snapshot should use findById.
      // Map assistant relation to a createdByName string so the DTO
      // matches what the frontend expects.
      for (const v of versions) {
        const a = v.assistant as any;
        if (a && (a.firstName || a.lastName)) {
          (v as any).createdByName = `${a.firstName ?? ""} ${a.lastName ?? ""}`.trim();
        }
      }
      return Ok(versions);
    } catch {
      return Err("Greška pri učitavanju verzija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(versionId: number): Promise<Result<SheetVersion | null>> {
    try {
      const version = await this.repo.findOne({
        where: { id: versionId },
        relations: ["sheet", "assistant"],
      });
      if (!version) return Ok(null);
      const fullSnapshot = await this.reconstructFullSnapshot(version);
      version.snapshot = fullSnapshot;
      const a = version.assistant as any;
      if (a && (a.firstName || a.lastName)) {
        (version as any).createdByName = `${a.firstName ?? ""} ${a.lastName ?? ""}`.trim();
      }
      return Ok(version);
    } catch {
      return Err("Greška pri učitavanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(versionId: number): Promise<Result<void>> {
    try {
      await this.repo.delete(versionId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySheet(sheetId: number): Promise<number> {
    try {
      return await this.repo.count({ where: { sheet: { id: sheetId } } });
    } catch {
      return 0;
    }
  }

  async deleteOldest(sheetId: number): Promise<Result<void>> {
    try {
      const oldest = await this.repo.findOne({
        where: { sheet: { id: sheetId } },
        order: { createdAt: "ASC" },
      });
      if (oldest) {
        await this.repo.delete(oldest.id);
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju najstarije verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}