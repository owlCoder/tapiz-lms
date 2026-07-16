import type { Result } from "../../../shared/result";
import type { CreateSyllabusWeekDto, SyllabusWeekDto, UpdateSyllabusWeekDto } from "../../dto/syllabus/SyllabusDto";

export interface ISyllabusRepository {
  listBySubject(subjectId: number): Promise<Result<SyllabusWeekDto[]>>;
  create(subjectId: number, dto: CreateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>>;
  update(id: number, dto: UpdateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>>;
  getById(id: number): Promise<Result<SyllabusWeekDto>>;
  delete(id: number): Promise<Result<void>>;
}
