import type { IDepartmentQuotaRepository } from "../../../Domain/repositories/institution/IDepartmentQuotaRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { DepartmentQuotaDto, UpsertDepartmentQuotaDto } from "../../../Domain/dto/admin/DepartmentQuotaDto";
import type { DepartmentUsageRowDto } from "../../../Domain/dto/admin/DepartmentUsageDto";
import { Ok, type Result } from "../../../shared/result";
import { ensureFacultyDepartment } from "../facultyManager/facultyManagerShared";

function toDto(departmentId: number, allocation: { maxStorageBytes: number | null; updatedAt: Date } | null): DepartmentQuotaDto {
  return {
    departmentId,
    maxStorageBytes: allocation?.maxStorageBytes ?? null,
    updatedAt: allocation ? allocation.updatedAt.toISOString() : null,
  };
}

export class DepartmentQuotaService {
  constructor(
    private readonly quotaRepo: IDepartmentQuotaRepository,
    private readonly departmentRepo: IDepartmentRepository,
    private readonly studentRepo: IStudentBaseRepository,
  ) {}

  async getQuota(departmentId: number, facultyId: number): Promise<Result<DepartmentQuotaDto>> {
    const department = await ensureFacultyDepartment(this.departmentRepo, departmentId, facultyId);
    if (!department.ok) return department;

    const found = await this.quotaRepo.findByDepartment(departmentId);
    if (!found.ok) return found;
    return Ok(toDto(departmentId, found.value));
  }

  async upsertQuota(departmentId: number, facultyId: number, input: UpsertDepartmentQuotaDto, actorId: number): Promise<Result<DepartmentQuotaDto>> {
    const department = await ensureFacultyDepartment(this.departmentRepo, departmentId, facultyId);
    if (!department.ok) return department;

    const saved = await this.quotaRepo.upsert(departmentId, {
      maxStorageBytes: input.maxStorageBytes ?? null,
      createdBy: actorId,
    });
    if (!saved.ok) return saved;
    return Ok(toDto(departmentId, saved.value));
  }

  /**
   * One row per department of `facultyId`: quota allocation (real) + active-student count broken
   * down by smer (approximated — see `IStudentBaseRepository.countActiveByDepartmentsGroupedBySmer`,
   * no direct student→department link exists in this schema). Storage *consumption* per department is
   * intentionally not attempted: the storage service only tracks usage at faculty/university
   * scope, so only the allocated quota is shown here.
   */
  async getFacultyDepartmentUsage(facultyId: number): Promise<Result<DepartmentUsageRowDto[]>> {
    const departments = await this.departmentRepo.findByFaculty(facultyId);
    if (!departments.ok) return departments as unknown as Result<DepartmentUsageRowDto[]>;
    if (departments.value.length === 0) return Ok([]);

    const departmentIds = departments.value.map((d) => d.id);
    const [allocations, studentCountsBySmer] = await Promise.all([
      this.quotaRepo.findByFaculty(facultyId),
      this.studentRepo.countActiveByDepartmentsGroupedBySmer(departmentIds),
    ]);
    if (!allocations.ok) return allocations as unknown as Result<DepartmentUsageRowDto[]>;
    if (!studentCountsBySmer.ok) return studentCountsBySmer as unknown as Result<DepartmentUsageRowDto[]>;

    const allocationByDept = new Map(allocations.value.map((a) => [a.departmentId, a]));
    return Ok(departments.value.map((d) => {
      const allocation = allocationByDept.get(d.id);
      const bySmerMap = studentCountsBySmer.value.get(d.id) ?? new Map<string, number>();
      const bySmer = Array.from(bySmerMap.entries())
        .map(([smer, activeStudentCount]) => ({ smer, activeStudentCount }))
        .sort((a, b) => a.smer.localeCompare(b.smer));
      return {
        departmentId: d.id,
        departmentName: d.name,
        maxStorageBytes: allocation?.maxStorageBytes ?? null,
        activeStudentCount: bySmer.reduce((sum, s) => sum + s.activeStudentCount, 0),
        bySmer,
      };
    }));
  }
}
