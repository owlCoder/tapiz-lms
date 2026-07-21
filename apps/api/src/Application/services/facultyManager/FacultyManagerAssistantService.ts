import bcrypt from "bcryptjs";
import { SALT_ROUNDS } from "../../../shared/config";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Subject } from "../../../Domain/models/Subject";
import type { CreateFacultyAssistantDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";
import type { Result } from "../../../shared/result";
import { Ok } from "../../../shared/result";
import { ensureFacultyAssistant } from "./facultyManagerShared";

type AssistantListItem = Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">;

export class FacultyManagerAssistantService {
  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly subjectAssistantRepo?: ISubjectAssistantBaseRepository,
  ) {}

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
