import type { Result } from "../../../shared/result";
import type { UserRole } from "../../types";
import type { CreateSyllabusWeekDto, SyllabusWeekDto, UpdateSyllabusWeekDto } from "../../dto/syllabus/SyllabusDto";

export interface ISyllabusService {
  listForSubject(userId: number, role: UserRole, subjectId: number): Promise<Result<SyllabusWeekDto[]>>;
  create(assistantId: number, subjectId: number, dto: CreateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>>;
  update(assistantId: number, id: number, dto: UpdateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
}
