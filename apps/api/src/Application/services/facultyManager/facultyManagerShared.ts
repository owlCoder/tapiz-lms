import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import type { Student } from "../../../Domain/models/Student";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../shared/result";

export function requireStudyProgramRepo(
  repo?: IStudyProgramRepository,
): Result<IStudyProgramRepository> {
  if (!repo) {
    return Err("Repozitorijum smerova nije dostupan", StatusByCode[ErrorCode.INTERNAL]);
  }
  return Ok(repo);
}

export async function ensureFacultyDepartment(
  departmentRepo: IDepartmentRepository,
  departmentId: number,
  facultyId: number,
  message: string,
): Promise<Result<Department>> {
  const result = await departmentRepo.findById(departmentId);
  if (!result.ok) return result;
  if ((result.value as Department | null)?.facultyId !== facultyId) {
    return Err(message, StatusByCode[ErrorCode.FORBIDDEN]);
  }
  return Ok(result.value as Department);
}

export async function ensureFacultyChair(
  chairRepo: IChairRepository,
  departmentRepo: IDepartmentRepository,
  chairId: number,
  facultyId: number,
  notFoundMessage: string,
  forbiddenMessage: string,
): Promise<Result<Chair>> {
  const chair = await chairRepo.findById(chairId);
  if (!chair.ok) return chair;
  if (!chair.value) return Err(notFoundMessage, StatusByCode[ErrorCode.NOT_FOUND]);

  const dept = await departmentRepo.findById(chair.value.departmentId);
  if (!dept.ok || !dept.value || dept.value.facultyId !== facultyId) {
    return Err(forbiddenMessage, StatusByCode[ErrorCode.FORBIDDEN]);
  }

  return Ok(chair.value);
}

export async function ensureFacultyAssistant(
  assistantRepo: IAssistantRepository,
  assistantId: number,
  facultyId: number,
  message: string,
): Promise<Result<Assistant>> {
  const result = await assistantRepo.findById(assistantId);
  if (!result.ok) return result;
  if ((result.value as Assistant).facultyId !== facultyId) {
    return Err(message, StatusByCode[ErrorCode.FORBIDDEN]);
  }
  return Ok(result.value as Assistant);
}

export async function ensureFacultyStudent(
  studentRepo: IStudentBaseRepository,
  studentId: number,
  facultyId: number,
  message: string,
): Promise<Result<Student>> {
  const result = await studentRepo.findByIdFull(studentId);
  if (!result.ok) return result;
  if ((result.value as Student).facultyId !== facultyId) {
    return Err(message, StatusByCode[ErrorCode.FORBIDDEN]);
  }
  return Ok(result.value as Student);
}
