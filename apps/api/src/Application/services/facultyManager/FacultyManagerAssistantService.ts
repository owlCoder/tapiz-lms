import bcrypt from "bcryptjs";
import { SALT_ROUNDS } from "../../../shared/config";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Subject } from "../../../Domain/models/Subject";
import type { CreateFacultyAssistantDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { Result } from "../../../shared/result";
import { Ok } from "../../../shared/result";
import { ensureFacultyAssistant, ensureFacultyChair, ensureFacultyDepartment } from "./facultyManagerShared";

type AssistantListItem = Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">;

export class FacultyManagerAssistantService {
  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly subjectAssistantRepo?: ISubjectAssistantBaseRepository,
    private readonly departmentRepo?: IDepartmentRepository,
    private readonly chairRepo?: IChairRepository,
  ) {}

  /**
   * The assistant belonging to the caller's faculty says nothing about the chair/department ids in
   * the request body. Without this, an FM could move their assistant onto another faculty's chair
   * or department, corrupting that faculty's org chart and leaking the assistant into its
   * department-scoped student listings.
   */
  private async ensureOrgUnitsInFaculty(
    facultyId: number,
    chairId: number | null | undefined,
    departmentId: number | null | undefined,
  ): Promise<Result<void>> {
    if (chairId != null && this.chairRepo && this.departmentRepo) {
      const chair = await ensureFacultyChair(
        this.chairRepo,
        this.departmentRepo,
        chairId,
        facultyId,
        "Katedra nije pronađena",
        "Katedra ne pripada vašem fakultetu",
      );
      if (!chair.ok) return chair;
    }
    if (departmentId != null && this.departmentRepo) {
      const department = await ensureFacultyDepartment(
        this.departmentRepo,
        departmentId,
        facultyId,
        "Departman ne pripada vašem fakultetu",
      );
      if (!department.ok) return department;
    }
    return Ok(undefined);
  }

  async getAssistants(facultyId: number): Promise<Result<AssistantListItem[]>> {
    return this.assistantRepo.findByFaculty(facultyId);
  }

  /** Subjects/sections an assistant covers — staff-directory reverse lookup, FM-scoped. */
  async getAssistantSubjects(id: number, facultyId: number): Promise<Result<Subject[]>> {
    const assistant = await ensureFacultyAssistant(
      this.assistantRepo,
      id,
      facultyId,
      "Asistent ne pripada vašem fakultetu",
    );
    if (!assistant.ok) return assistant;
    if (!this.subjectAssistantRepo) return Ok([]);
    return this.subjectAssistantRepo.findSubjectsByAssistant(id);
  }

  async assignAssistantToChair(assistantId: number, facultyId: number, chairId: number | null, departmentId: number | null): Promise<Result<void>> {
    const assistant = await ensureFacultyAssistant(
      this.assistantRepo,
      assistantId,
      facultyId,
      "Asistent ne pripada vašem fakultetu",
    );
    if (!assistant.ok) return assistant;

    const orgScope = await this.ensureOrgUnitsInFaculty(facultyId, chairId, departmentId);
    if (!orgScope.ok) return orgScope;

    await this.assistantRepo.update({ ...assistant.value, chairId, departmentId } as Assistant);
    return Ok(undefined);
  }

  async getAssistantById(id: number, facultyId: number): Promise<Result<Assistant>> {
    const assistant = await ensureFacultyAssistant(
      this.assistantRepo,
      id,
      facultyId,
      "Asistent ne pripada vašem fakultetu",
    );
    if (!assistant.ok) return assistant;
    return assistant;
  }

  async updateAssistant(
    id: number,
    facultyId: number,
    data: Partial<Pick<Assistant, "firstName" | "lastName" | "email" | "departmentId" | "chairId">>,
  ): Promise<Result<void>> {
    const assistant = await ensureFacultyAssistant(
      this.assistantRepo,
      id,
      facultyId,
      "Asistent ne pripada vašem fakultetu",
    );
    if (!assistant.ok) return assistant;

    const orgScope = await this.ensureOrgUnitsInFaculty(facultyId, data.chairId, data.departmentId);
    if (!orgScope.ok) return orgScope;

    await this.assistantRepo.update({ ...assistant.value, ...data } as Assistant);
    return Ok(undefined);
  }

  async activateAssistant(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    const assistant = await ensureFacultyAssistant(
      this.assistantRepo,
      id,
      facultyId,
      "Asistent ne pripada vašem fakultetu",
    );
    if (!assistant.ok) return assistant;

    await this.assistantRepo.update({ ...assistant.value, isActive } as Assistant);
    return Ok(undefined);
  }

  async createAssistant(facultyId: number, data: CreateFacultyAssistantDto): Promise<Result<Assistant>> {
    const orgScope = await this.ensureOrgUnitsInFaculty(facultyId, data.chairId, data.departmentId);
    if (!orgScope.ok) return orgScope as Result<Assistant>;

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    let universityId: number | null = null;

    if (this.facultyRepo) {
      const faculty = await this.facultyRepo.findById(facultyId);
      if (faculty.ok) universityId = faculty.value?.universityId ?? null;
    }

    return this.assistantRepo.save({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash,
      facultyId,
      universityId,
      departmentId: data.departmentId ?? null,
      chairId: data.chairId ?? null,
      isActive: true,
      twoFactorEnabled: false,
      twoFactorMethod: "email",
    });
  }
}
