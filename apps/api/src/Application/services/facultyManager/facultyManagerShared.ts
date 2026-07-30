import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import type { Student } from "../../../Domain/models/Student";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, Ok, type Result } from "../../../shared/result";

export function requireStudyProgramRepo(
  repo?: IStudyProgramRepository,
): Result<IStudyProgramRepository> {
  if (!repo) {
    return ErrCode(MessageCode.PROGRAM_REPOSITORY_UNAVAILABLE);
  }
  return Ok(repo);
}

/*
 * Each helper below answers one question: does this entity exist *and* belong to the caller's
 * faculty? A faculty manager may only ever act inside their own faculty, so these are the
 * checks that keep one faculty's data out of another's reach.
 *
 * The failure code is fixed per helper rather than passed in by the caller — which entity was
 * being checked is exactly what the helper already knows, and every call site was passing the
 * one message that matched.
 */

export async function ensureFacultyDepartment(
  departmentRepo: IDepartmentRepository,
  departmentId: number,
  facultyId: number,
): Promise<Result<Department>> {
  const result = await departmentRepo.findById(departmentId);
  if (!result.ok) return result;
  if ((result.value as Department | null)?.facultyId !== facultyId) {
    return ErrCode(MessageCode.DEPARTMENT_DOES_NOT_BELONG);
  }
  return Ok(result.value as Department);
}

export async function ensureFacultyChair(
  chairRepo: IChairRepository,
  departmentRepo: IDepartmentRepository,
  chairId: number,
  facultyId: number,
): Promise<Result<Chair>> {
  const chair = await chairRepo.findById(chairId);
  if (!chair.ok) return chair;
  if (!chair.value) return ErrCode(MessageCode.CHAIR_NOT_FOUND);

  // A chair belongs to a faculty only through its department, so ownership is checked there.
  const dept = await departmentRepo.findById(chair.value.departmentId);
  if (!dept.ok || !dept.value || dept.value.facultyId !== facultyId) {
    return ErrCode(MessageCode.ACCESS_DENIED);
  }

  return Ok(chair.value);
}

export async function ensureFacultyAssistant(
  assistantRepo: IAssistantRepository,
  assistantId: number,
  facultyId: number,
): Promise<Result<Assistant>> {
  const result = await assistantRepo.findById(assistantId);
  if (!result.ok) return result;
  if ((result.value as Assistant).facultyId !== facultyId) {
    return ErrCode(MessageCode.ACCESS_DENIED);
  }
  return Ok(result.value as Assistant);
}

export async function ensureFacultyStudent(
  studentRepo: IStudentBaseRepository,
  studentId: number,
  facultyId: number,
): Promise<Result<Student>> {
  const result = await studentRepo.findByIdFull(studentId);
  if (!result.ok) return result;
  if ((result.value as Student).facultyId !== facultyId) {
    return ErrCode(MessageCode.ACCESS_DENIED);
  }
  return Ok(result.value as Student);
}
