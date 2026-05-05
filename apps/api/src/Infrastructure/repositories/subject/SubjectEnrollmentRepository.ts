import { Brackets, DataSource, Repository } from "typeorm";
import { Subject } from "../../../Domain/models/Subject";
import { StudentSubject } from "../../../Domain/models/StudentSubject";
import { Student } from "../../../Domain/models/Student";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { PageQuery, PageResult } from "../../../core/pagination";

export class SubjectEnrollmentRepository implements ISubjectEnrollmentRepository {
  private readonly subjectRepo: Repository<Subject>;
  private readonly ssRepo: Repository<StudentSubject>;
  private readonly studentRepo: Repository<Student>;

  constructor(dataSource: DataSource) {
    this.subjectRepo = dataSource.getRepository(Subject);
    this.ssRepo = dataSource.getRepository(StudentSubject);
    this.studentRepo = dataSource.getRepository(Student);
  }

  async findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>> {
    try {
      const enrollment = await this.ssRepo.findOne({
        where: { student: { id: studentId }, subject: { id: subjectId } },
      });
      return Ok(enrollment);
    } catch {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    try {
      const rows = await this.ssRepo.find({
        where: { student: { id: studentId } },
        relations: ["subject"],
      });
      return Ok(rows.map((r) => r.subject));
    } catch {
      return Err("Greška pri učitavanju predmeta studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    try {
      const enrollments = await this.ssRepo.find({
        where: { subject: { id: subjectId } },
        relations: ["student"],
        select: {
          id: true,
          student: {
            id: true,
            smer: true,
            indexNumber: true,
            enrollmentYear: true,
            lastName: true,
            firstName: true,
          }
        },
        order: { enrolledAt: "ASC" },
      });
      return Ok(enrollments);
    } catch {
      return Err("Greška pri učitavanju studenata predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAvailableStudentsPaged(
    subjectId: number,
    query: PageQuery,
    { smer, enrollmentYear, search }: { smer?: string; enrollmentYear?: number; search?: string }
  ): Promise<Result<PageResult<Student>>> {
    try {
      const qb = this.studentRepo
        .createQueryBuilder("student")
        .select([
          "student.id",
          "student.smer",
          "student.indexNumber",
          "student.enrollmentYear",
          "student.lastName",
          "student.firstName",
        ])
        .leftJoin("student.studentSubjects", "ss", "ss.subject.id = :subjectId", { subjectId })
        .where("ss.id IS NULL")
        .andWhere("student.isActive = true");

      if (smer) {
        qb.andWhere("student.smer = :smer", { smer });
      }
      if (enrollmentYear) {
        qb.andWhere("student.enrollmentYear = :enrollmentYear", { enrollmentYear });
      }
      if (search?.trim()) {
        const searchTerm = `%${search.toLowerCase()}%`;
        qb.andWhere(
          new Brackets((qb2) => {
            qb2.where("LOWER(student.lastName) LIKE :searchTerm")
              .orWhere("LOWER(student.firstName) LIKE :searchTerm");
          }),
          { searchTerm }
        );
      }

      qb.orderBy("student.lastName", "ASC")
        .addOrderBy("student.firstName", "ASC")
        .addOrderBy("student.indexNumber", "ASC");

      const total = await qb.getCount();
      const students = await qb
        .skip((query.page - 1) * query.limit)
        .take(query.limit)
        .getMany();

      return Ok({
        data: students,
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      });
    } catch {
      return Err("Greška pri učitavanju dostupnih studenata", 500);
    }
  }

  async findBrowsableSubjects(studentId: number): Promise<Result<Subject[]>> {
    try {
      const subjects = await this.subjectRepo
        .createQueryBuilder("subject")
        .leftJoin("subject.studentSubjects", "ss", "ss.student.id = :studentId", { studentId })
        .where("ss.id IS NULL")
        .andWhere("subject.isActive = true")
        .andWhere("subject.allowSelfEnrollment = true")
        .orderBy("subject.name", "ASC")
        .getMany();
      return Ok(subjects);
    } catch {
      return Err("Greška pri učitavanju predmeta za upis", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>> {
    try {
      const student = await this.studentRepo.findOneBy({ id: studentId });
      if (!student) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const subject = await this.subjectRepo.findOneBy({ id: subjectId });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const entity = this.ssRepo.create({ student, subject });
      const saved = await this.ssRepo.save(entity);
      return Ok(saved);
    } catch (e: unknown) {
      if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505") {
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
    } catch {
      return Err("Greška pri otpisu studenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}