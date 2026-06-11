import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { Chair } from "../../../Domain/models/Chair";
import type { Department } from "../../../Domain/models/Department";
import type { ChairUpdateDto, DepartmentUpdateDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";
import type { Result } from "../../../shared/result";
import { ensureFacultyChair, ensureFacultyDepartment } from "./facultyManagerShared";

export class FacultyManagerDepartmentService {
  constructor(
    private readonly departmentRepo: IDepartmentRepository,
    private readonly chairRepo: IChairRepository,
  ) {}

  async getDepartments(facultyId: number): Promise<Result<Department[]>> {
    return this.departmentRepo.findByFaculty(facultyId);
  }

  async createDepartment(facultyId: number, name: string, shortName?: string): Promise<Result<Department>> {
    return this.departmentRepo.create({ facultyId, name, shortName: shortName ?? null, isActive: true });
  }

  async updateDepartment(id: number, facultyId: number, data: DepartmentUpdateDto): Promise<Result<Department>> {
    const department = await ensureFacultyDepartment(
      this.departmentRepo,
      id,
      facultyId,
      "Departman nije pronađen ili ne pripada vašem fakultetu",
    );
    if (!department.ok) return department;
    return this.departmentRepo.update(id, data);
  }

  async deleteDepartment(id: number, facultyId: number): Promise<Result<void>> {
    const department = await ensureFacultyDepartment(
      this.departmentRepo,
      id,
      facultyId,
      "Departman nije pronađen ili ne pripada vašem fakultetu",
    );
    if (!department.ok) return department;
    return this.departmentRepo.delete(id);
  }

  async getChairs(departmentId: number, facultyId: number): Promise<Result<Chair[]>> {
    const department = await ensureFacultyDepartment(
      this.departmentRepo,
      departmentId,
      facultyId,
      "Departman ne pripada vašem fakultetu",
    );
    if (!department.ok) return department;
    return this.chairRepo.findByDepartment(departmentId);
  }

  async createChair(departmentId: number, facultyId: number, name: string, shortName?: string): Promise<Result<Chair>> {
    const department = await ensureFacultyDepartment(
      this.departmentRepo,
      departmentId,
      facultyId,
      "Departman ne pripada vašem fakultetu",
    );
    if (!department.ok) return department;
    return this.chairRepo.create({ departmentId, name, shortName: shortName ?? null, isActive: true });
  }

  async updateChair(id: number, facultyId: number, data: ChairUpdateDto): Promise<Result<Chair>> {
    const chair = await ensureFacultyChair(
      this.chairRepo,
      this.departmentRepo,
      id,
      facultyId,
      "Katedra nije pronađena",
      "Katedra ne pripada vašem fakultetu",
    );
    if (!chair.ok) return chair;
    return this.chairRepo.update(id, data);
  }

  async deleteChair(id: number, facultyId: number): Promise<Result<void>> {
    const chair = await ensureFacultyChair(
      this.chairRepo,
      this.departmentRepo,
      id,
      facultyId,
      "Katedra nije pronađena",
      "Katedra ne pripada vašem fakultetu",
    );
    if (!chair.ok) return chair;
    return this.chairRepo.delete(id);
  }
}
