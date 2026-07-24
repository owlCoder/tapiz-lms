import type { Result } from "../../../shared/result";
import type { Assistant } from "../../models/Assistant";
import type { Department } from "../../models/Department";
import type { Chair } from "../../models/Chair";
import type { StudyProgram } from "../../models/StudyProgram";
import type { FacultyManager } from "../../models/FacultyManager";
import type { Student } from "../../models/Student";
import type { Subject } from "../../models/Subject";
import type { ChairUpdateDto, CreateFacultyAssistantDto, DepartmentUpdateDto } from "../../dto/facultyManager/FacultyManagerPayloadDto";

export interface IFacultyManagerService {
  getProfile(managerId: number): Promise<Result<FacultyManager | null>>;

  getDepartments(facultyId: number): Promise<Result<Department[]>>;
  createDepartment(facultyId: number, name: string, shortName?: string): Promise<Result<Department>>;
  updateDepartment(id: number, facultyId: number, data: DepartmentUpdateDto): Promise<Result<Department>>;
  deleteDepartment(id: number, facultyId: number): Promise<Result<void>>;

  getChairs(departmentId: number, facultyId: number): Promise<Result<Chair[]>>;
  createChair(departmentId: number, facultyId: number, name: string, shortName?: string): Promise<Result<Chair>>;
  updateChair(id: number, facultyId: number, data: ChairUpdateDto): Promise<Result<Chair>>;
  deleteChair(id: number, facultyId: number): Promise<Result<void>>;

  getDepartmentSubjects(facultyId: number, studyProgramId?: number): Promise<Result<Pick<Subject, "id" | "name" | "code" | "isActive" | "departmentId" | "assistant_id" | "weeklyHours" | "studyProgramId">[]>>;
  assignSubjectDepartment(subjectId: number, facultyId: number, departmentId: number | null): Promise<Result<void>>;

  getAssistants(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>>;
  assignAssistantToChair(assistantId: number, facultyId: number, chairId: number | null, departmentId: number | null): Promise<Result<void>>;
  getAssistantById(id: number, facultyId: number): Promise<Result<Assistant>>;
  createAssistant(facultyId: number, data: CreateFacultyAssistantDto): Promise<Result<Assistant>>;
  updateAssistant(id: number, facultyId: number, data: Partial<Pick<Assistant, "firstName" | "lastName" | "email" | "departmentId" | "chairId">>): Promise<Result<void>>;
  activateAssistant(id: number, facultyId: number, isActive: boolean): Promise<Result<void>>;
  getAssistantSubjects(id: number, facultyId: number): Promise<Result<Subject[]>>;

  getStudents(facultyId: number): Promise<Result<Student[]>>;
  getStudentById(id: number, facultyId: number): Promise<Result<Student>>;
  getPendingStudents(facultyId: number): Promise<Result<Student[]>>;
  activateStudent(id: number, facultyId: number, isActive: boolean): Promise<Result<void>>;
  approveStudent(id: number, facultyId: number): Promise<Result<void>>;

  getStudyPrograms(facultyId: number): Promise<Result<StudyProgram[]>>;
  createStudyProgram(facultyId: number, name: string, shortName: string, fullName?: string, englishName?: string): Promise<Result<StudyProgram>>;
  updateStudyProgram(id: number, facultyId: number, data: { name?: string; shortName?: string; fullName?: string | null; englishName?: string | null }): Promise<Result<StudyProgram>>;
  setStudyProgramActive(id: number, facultyId: number, isActive: boolean): Promise<Result<StudyProgram>>;
}
