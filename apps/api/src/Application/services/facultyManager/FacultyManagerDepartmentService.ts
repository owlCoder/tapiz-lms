import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { Chair } from "../../../Domain/models/Chair";
import type { Department } from "../../../Domain/models/Department";
import type { Subject } from "../../../Domain/models/Subject";
import type { ChairUpdateDto, DepartmentUpdateDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";
import { Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { ensureFacultyChair, ensureFacultyDepartment } from "./facultyManagerShared";

type SubjectListItem = Pick<Subject, "id" | "name" | "code" | "isActive" | "departmentId" | "assistant_id" | "weeklyHours" | "studyProgramId">;

export class FacultyManagerDepartmentService {
  constructor(
    private readonly departmentRepo: IDepartmentRepository,
    private readonly chairRepo: IChairRepository,
    private readonly subjectRepo?: ISubjectBaseRepository,
  ) {}

  /** Subjects owned by this faculty, with their current department (or null = "Unassigned"). Optional `studyProgramId` scopes to one program (for the timetable generate-version form's auto-populate). */
  async getSubjects(facultyId: number, studyProgramId?: number): Promise<Result<SubjectListItem[]>> {
    if (!this.subjectRepo) return Err("Repozitorijum predmeta nije dostupan", StatusByCode[ErrorCode.INTERNAL]);
    return this.subjectRepo.findByFaculty(facultyId, studyProgramId);
  }

  /** Assigns (or clears, when `departmentId` is null) a subject's department link. */
  async assignSubjectDepartment(subjectId: number, facultyId: number, departmentId: number | null): Promise<Result<void>> {
    if (!this.subjectRepo) return Err("Repozitorijum predmeta nije dostupan", StatusByCode[ErrorCode.INTERNAL]);

    const subjects = await this.subjectRepo.findByFaculty(facultyId);
    if (!subjects.ok) return subjects;
    if (!subjects.value.some((s) => s.id === subjectId)) {
      return Err("Predmet ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    if (departmentId != null) {
      const department = await ensureFacultyDepartment(
        this.departmentRepo,
        departmentId,
        facultyId,
        "Departman ne pripada vašem fakultetu",
      );
      if (!department.ok) return department;
    }

    return this.subjectRepo.updateDepartment(subjectId, departmentId);
  }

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
