import { AppDataSource } from "../../config/database";
import { Subject } from "../../entities/Subject";
import { StudentSubject } from "../../entities/StudentSubject";
import { Student } from "../../entities/Student";
import { ISubjectRepository } from "../../Domain/repositories/ISubjectRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class SubjectRepository implements ISubjectRepository {
  private get repo() {
    return AppDataSource.getRepository(Subject);
  }
  private get ssRepo() {
    return AppDataSource.getRepository(StudentSubject);
  }

  async findAll(): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo.find({
        order: { name: "ASC" },
        relations: ["assistant"],
      });
      return Ok(subjects);
    } catch (e) {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo.find({
        where: { assistant: { id: assistantId } },
        order: { name: "ASC" },
      });
      return Ok(subjects);
    } catch (e) {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Subject | null>> {
    try {
      const subject = await this.repo.findOne({
        where: { id },
        relations: ["assistant"],
      });
      return Ok(subject);
    } catch (e) {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByCode(code: string): Promise<Result<Subject | null>> {
    try {
      return Ok(await this.repo.findOneBy({ code }));
    } catch (e) {
      return Err("Greška pri pretrazi predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(subject: Partial<Subject>): Promise<Result<Subject>> {
    try {
      const entity = this.repo.create(subject);
      return Ok(await this.repo.save(entity));
    } catch (e) {
      return Err("Greška pri čuvanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(subject: Subject): Promise<Result<Subject>> {
    try {
      return Ok(await this.repo.save(subject));
    } catch (e) {
      return Err("Greška pri ažuriranju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>> {
    try {
      const enrollment = await this.ssRepo.findOne({
        where: { student: { id: studentId }, subject: { id: subjectId } },
      });
      return Ok(enrollment);
    } catch (e) {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    try {
      const rows = await this.ssRepo.find({
        where: { student: { id: studentId } },
        relations: ["subject"],
      });
      return Ok(rows.map((r: StudentSubject) => r.subject));
    } catch (e) {
      return Err("Greška pri učitavanju predmeta studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    try {
      const rows = await this.ssRepo.find({
        where: { subject: { id: subjectId } },
        relations: ["student"],
        order: { enrolledAt: "ASC" },
      });
      return Ok(rows);
    } catch (e) {
      return Err("Greška pri učitavanju studenata predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>> {
    try {
      const studentRepo = AppDataSource.getRepository(Student);
      const student = await studentRepo.findOneBy({ id: studentId });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const subject = await this.repo.findOneBy({ id: subjectId });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const entity = this.ssRepo.create({ student, subject });
      return Ok(await this.ssRepo.save(entity));
    } catch (e: any) {
      if (e?.code === "23505") {
        return Err("Student je već upisan na ovaj predmet", StatusByCode[ErrorCode.CONFLICT]);
      }
      return Err("Greška pri upisu studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> {
    try {
      await this.ssRepo.delete({
        student: { id: studentId },
        subject: { id: subjectId },
      });
      return Ok(undefined);
    } catch (e) {
      return Err("Greška pri otpisu studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
