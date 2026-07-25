import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { University } from "../../../Domain/models/University";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import {
  getUniversitiesCache, setUniversitiesCache, invalidateUniversitiesCache,
  getFacultiesCache, setFacultiesCache, invalidateFacultiesCache,
} from "../../../Infrastructure/cache/institutionCache";
const MAX_LOGO_BASE64_BYTES = 3 * 1024 * 1024; // ~2 MB decoded

export class InstitutionService implements IInstitutionService {
  constructor(
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly departmentRepo: IDepartmentRepository,
    private readonly chairRepo: IChairRepository,
  ) {}

  // ── Universities ────────────────────────────────────────────────────────────

  async getAllUniversities(): Promise<Result<University[]>> {
    const cached = await getUniversitiesCache();
    if (cached) return { ok: true, value: cached };
    const result = await this.universityRepo.findAll();
    if (result.ok) void setUniversitiesCache(result.value);
    return result;
  }

  async getUniversityById(id: number): Promise<Result<University | null>> {
    return this.universityRepo.findById(id);
  }

  async createUniversity(data: Omit<University, "id" | "createdAt">): Promise<Result<University>> {
    const result = await this.universityRepo.create(data);
    if (result.ok) await invalidateUniversitiesCache();
    return result;
  }

  async updateUniversity(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>> {
    const result = await this.universityRepo.update(id, data);
    if (result.ok) await invalidateUniversitiesCache();
    return result;
  }

  async deleteUniversity(id: number): Promise<Result<void>> {
    const result = await this.universityRepo.delete(id);
    if (result.ok) {
      await invalidateUniversitiesCache();
      await invalidateFacultiesCache(id);
    }
    return result;
  }

  async setUniversityLicense(id: number, plan: University["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<University>> {
    const result = await this.universityRepo.update(id, {
      plan,
      licenseActive,
      licenseExpiresAt,
      licenseUpdatedAt: new Date(),
    });
    if (result.ok) await invalidateUniversitiesCache();
    return result;
  }

  // ── Faculties ───────────────────────────────────────────────────────────────

  async getFacultiesByUniversity(universityId: number): Promise<Result<Faculty[]>> {
    const cached = await getFacultiesCache(universityId);
    if (cached) return { ok: true, value: cached };
    const result = await this.facultyRepo.findByUniversity(universityId);
    if (result.ok) void setFacultiesCache(universityId, result.value);
    return result;
  }

  async getFacultyById(id: number): Promise<Result<Faculty | null>> {
    return this.facultyRepo.findById(id);
  }

  async createFaculty(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>> {
    const univResult = await this.universityRepo.findById(data.universityId);
    if (!univResult.ok) return univResult;
    if (!univResult.value) return ErrCode(MessageCode.UNIVERSITY_NOT_FOUND);
    const result = await this.facultyRepo.create(data);
    if (result.ok) await invalidateFacultiesCache(data.universityId);
    return result;
  }

  async updateFaculty(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>> {
    // Read the current parent before the write: when the patch moves the faculty to another
    // university, busting only the incoming `universityId` would leave the faculty listed under
    // its old university for the full 24h TTL, so it would appear in both at once.
    const existing = await this.facultyRepo.findById(id);
    const previousUniversityId = existing.ok ? existing.value?.universityId : undefined;
    const result = await this.facultyRepo.update(id, data);
    if (result.ok) {
      // universityId isn't guaranteed to be in a partial update — passing `undefined` invalidates
      // broadly rather than risk leaving a stale list cached under an unknown university.
      await invalidateFacultiesCache(data.universityId);
      if (previousUniversityId !== undefined && previousUniversityId !== data.universityId) {
        await invalidateFacultiesCache(previousUniversityId);
      }
    }
    return result;
  }

  async deleteFaculty(id: number): Promise<Result<void>> {
    const existing = await this.facultyRepo.findById(id);
    const result = await this.facultyRepo.delete(id);
    if (result.ok) await invalidateFacultiesCache(existing.ok ? existing.value?.universityId : undefined);
    return result;
  }

  async setFacultyLicense(id: number, plan: Faculty["plan"], licenseActive: boolean, licenseExpiresAt: Date | null): Promise<Result<Faculty>> {
    const existing = await this.facultyRepo.findById(id);
    const result = await this.facultyRepo.update(id, {
      plan,
      licenseActive,
      licenseExpiresAt,
      licenseUpdatedAt: new Date(),
    });
    if (result.ok) await invalidateFacultiesCache(existing.ok ? existing.value?.universityId : undefined);
    return result;
  }

  async uploadFacultyLogo(id: number, logoBase64: string): Promise<Result<Faculty>> {
    if (!logoBase64.startsWith("data:image/png;base64,") && !logoBase64.startsWith("data:image/jpeg;base64,"))
      return ErrCode(MessageCode.INVALID_FILE_TYPE);
    if (logoBase64.length > MAX_LOGO_BASE64_BYTES)
      return ErrCode(MessageCode.FILE_TOO_LARGE, { maxMb: 2 });

    const existing = await this.facultyRepo.findById(id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.FACULTY_NOT_FOUND);

    const result = await this.facultyRepo.update(id, { logoUrl: logoBase64 });
    if (result.ok) await invalidateFacultiesCache(existing.value.universityId);
    return result;
  }

  async deleteFacultyLogo(id: number): Promise<Result<Faculty>> {
    const existing = await this.facultyRepo.findById(id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.FACULTY_NOT_FOUND);

    const result = await this.facultyRepo.update(id, { logoUrl: null });
    if (result.ok) await invalidateFacultiesCache(existing.value.universityId);
    return result;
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
