import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { University } from "../../../Domain/models/University";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err } from "../../../shared/result";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;

export class InstitutionService implements IInstitutionService {
  constructor(
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly departmentRepo: IDepartmentRepository,
    private readonly chairRepo: IChairRepository,
    private readonly storage: IFileStorageProvider,
  ) {}

  // ── Universities ────────────────────────────────────────────────────────────

  async getAllUniversities(): Promise<Result<University[]>> {
    return this.universityRepo.findAll();
  }

  async getUniversityById(id: number): Promise<Result<University | null>> {
    return this.universityRepo.findById(id);
  }

  async createUniversity(data: Omit<University, "id" | "createdAt">): Promise<Result<University>> {
    return this.universityRepo.create(data);
  }

  async updateUniversity(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>> {
    return this.universityRepo.update(id, data);
  }

  async deleteUniversity(id: number): Promise<Result<void>> {
    return this.universityRepo.delete(id);
  }

  async setUniversityLicense(id: number, plan: University["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<University>> {
    return this.universityRepo.update(id, {
      plan,
      licenseActive,
      licenseExpiresAt,
      licenseUpdatedAt: new Date(),
    });
  }

  // ── Faculties ───────────────────────────────────────────────────────────────

  async getFacultiesByUniversity(universityId: number): Promise<Result<Faculty[]>> {
    return this.facultyRepo.findByUniversity(universityId);
  }

  async getFacultyById(id: number): Promise<Result<Faculty | null>> {
    return this.facultyRepo.findById(id);
  }

  async createFaculty(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>> {
    const univResult = await this.universityRepo.findById(data.universityId);
    if (!univResult.ok) return univResult;
    if (!univResult.value) return Err("Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return this.facultyRepo.create(data);
  }

  async updateFaculty(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>> {
    return this.facultyRepo.update(id, data);
  }

  async deleteFaculty(id: number): Promise<Result<void>> {
    return this.facultyRepo.delete(id);
  }

  async setFacultyLicense(id: number, plan: Faculty["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<Faculty>> {
    return this.facultyRepo.update(id, {
      plan,
      licenseActive,
      licenseExpiresAt,
      licenseUpdatedAt: new Date(),
    });
  }

  async uploadFacultyLogo(id: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<Faculty>> {
    if (mimeType !== "image/png") return Err("Logo mora biti PNG fajl", StatusByCode[ErrorCode.VALIDATION]);
    if (buffer.byteLength > MAX_LOGO_SIZE) return Err("Logo ne sme biti veći od 2 MB", StatusByCode[ErrorCode.VALIDATION]);

    const existing = await this.facultyRepo.findById(id);
    if (!existing.ok) return existing;
    if (!existing.value) return Err("Fakultet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    if (existing.value.logoFileId) {
      try { await this.storage.delete(existing.value.logoFileId); } catch { /* ignore */ }
    }

    let uploaded;
    try {
      uploaded = await this.storage.upload(fileName, mimeType, buffer, `faculty-logos`);
    } catch (e) {
      return Err(`Greška pri upload-u: ${e instanceof Error ? e.message : String(e)}`, StatusByCode[ErrorCode.INTERNAL]);
    }

    let logoUrl: string;
    try {
      logoUrl = await this.storage.getDownloadUrl(uploaded.fileId);
    } catch {
      logoUrl = uploaded.fileId;
    }

    return this.facultyRepo.update(id, { logoUrl, logoFileId: uploaded.fileId });
  }

  async deleteFacultyLogo(id: number): Promise<Result<Faculty>> {
    const existing = await this.facultyRepo.findById(id);
    if (!existing.ok) return existing;
    if (!existing.value) return Err("Fakultet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    if (existing.value.logoFileId) {
      try { await this.storage.delete(existing.value.logoFileId); } catch { /* ignore */ }
    }

    return this.facultyRepo.update(id, { logoUrl: null, logoFileId: null });
  }

  // ── Departments ─────────────────────────────────────────────────────────────

  async getDepartmentsByFaculty(facultyId: number): Promise<Result<Department[]>> {
    return this.departmentRepo.findByFaculty(facultyId);
  }

  async createDepartment(data: Omit<Department, "id" | "createdAt">): Promise<Result<Department>> {
    return this.departmentRepo.create(data);
  }

  async updateDepartment(id: number, data: Partial<Omit<Department, "id" | "createdAt">>): Promise<Result<Department>> {
    return this.departmentRepo.update(id, data);
  }

  async deleteDepartment(id: number): Promise<Result<void>> {
    return this.departmentRepo.delete(id);
  }

  // ── Chairs ──────────────────────────────────────────────────────────────────

  async getChairsByDepartment(departmentId: number): Promise<Result<Chair[]>> {
    return this.chairRepo.findByDepartment(departmentId);
  }

  async createChair(data: Omit<Chair, "id" | "createdAt">): Promise<Result<Chair>> {
    return this.chairRepo.create(data);
  }

  async updateChair(id: number, data: Partial<Omit<Chair, "id" | "createdAt">>): Promise<Result<Chair>> {
    return this.chairRepo.update(id, data);
  }

  async deleteChair(id: number): Promise<Result<void>> {
    return this.chairRepo.delete(id);
  }
}
