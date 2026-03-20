import { Result } from "../../core/Result";
import { Subject } from "../../entities/Subject";
import { StudentSubject } from "../../entities/StudentSubject";

export interface ISubjectRepository {
  findAll(): Promise<Result<Subject[]>>;
  findAllByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  findById(id: number): Promise<Result<Subject | null>>;
  findByCode(code: string): Promise<Result<Subject | null>>;
  save(subject: Partial<Subject>): Promise<Result<Subject>>;
  update(subject: Subject): Promise<Result<Subject>>;

  // Student enrollment
  findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>>;
  findStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>>;
  unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
}
