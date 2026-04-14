import { DataSource, Repository } from "typeorm";
import { Subject } from "../../Domain/models/Subject";
import { StudentSubject } from "../../Domain/models/StudentSubject";
import { Student } from "../../Domain/models/Student";
import { ISubjectRepository } from "../../Domain/repositories/ISubjectRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class SubjectRepository implements ISubjectRepository {
  private readonly repo: Repository<Subject>;
  private readonly ssRepo: Repository<StudentSubject>;
  private readonly studentRepo: Repository<Student>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Subject);
    this.ssRepo = dataSource.getRepository(StudentSubject);
    this.studentRepo = dataSource.getRepository(Student);
  }

  async findAll(): Promise<Result<Subject[]>> {
    try {
      return Ok(await this.repo.find({ order: { name: "ASC" }, relations: ["assistant"] }));
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      return Ok(await this.repo.find({ where: { assistant: { id: assistantId } }, order: { name: "ASC" } }));
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Subject | null>> {
    try {
      return Ok(await this.repo.findOne({ where: { id }, relations: ["assistant"] }));
    } catch {
      return Err("Greška pri učitavanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByCode(code: string): Promise<Result<Subject | null>> {
    try {
      return Ok(await this.repo.findOneBy({ code }));
    } catch {
      return Err("Greška pri pretrazi predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(subject: Partial<Subject>): Promise<Result<Subject>> {
    try {
      return Ok(await this.repo.save(this.repo.create(subject)));
    } catch {
      return Err("Greška pri čuvanju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(subject: Subject): Promise<Result<Subject>> {
    try {
      return Ok(await this.repo.save(subject));
    } catch {
      return Err("Greška pri ažuriranju predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>> {
    try {
      return Ok(await this.ssRepo.findOne({ where: { student: { id: studentId }, subject: { id: subjectId } } }));
    } catch {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    try {
      const rows = await this.ssRepo.find({ where: { student: { id: studentId } }, relations: ["subject"] });
      return Ok(rows.map((r) => r.subject));
    } catch {
      return Err("Greška pri učitavanju predmeta studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    try {
      return Ok(await this.ssRepo.find({ where: { subject: { id: subjectId } }, relations: ["student"], order: { enrolledAt: "ASC" } }));
    } catch {
      return Err("Greška pri učitavanju studenata predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>> {
    try {
      const student = await this.studentRepo.findOneBy({ id: studentId });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const subject = await this.repo.findOneBy({ id: subjectId });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const entity = this.ssRepo.create({ student, subject });
      return Ok(await this.ssRepo.save(entity));
    } catch (e: unknown) {
      if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505") {
        return Err("Student je već upisan na ovaj predmet", StatusByCode[ErrorCode.CONFLICT]);
      }
      return Err("Greška pri upisu studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> {
    try {
      await this.ssRepo.delete({ student: { id: studentId }, subject: { id: subjectId } });
      return Ok(undefined);
    } catch {
      return Err("Greška pri otpisu studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.repo
        .createQueryBuilder("subject")
        .leftJoin("subject.assistant", "assistant")
        .leftJoin("subject.subjectAssistants", "sa")
        .where("subject.isActive = :active", { active: false })
        .andWhere("(assistant.id = :assistantId OR sa.assistantId = :assistantId)", { assistantId })
        .getMany();
      return Ok(subjects);
    } catch {
      return Err("Greška pri učitavanju neaktivnih predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
