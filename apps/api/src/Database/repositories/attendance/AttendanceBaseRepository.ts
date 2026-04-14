import { Repository, DataSource } from "typeorm";
import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../core/Result";
import { Attendance } from "../../../Domain/models/Attendance";
import { Student } from "../../../Domain/models/Student";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import { Session } from "../../../Domain/models/Session";

export class AttendanceBaseRepository implements IAttendanceBaseRepository {
  private readonly repo: Repository<Attendance>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Attendance);
  }

  async findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>> {
    try {
      const attendances = await this.repo
        .createQueryBuilder("a")
        .innerJoinAndSelect("a.session", "session")
        .innerJoin("session.subject", "subject")
        .where("a.student_id = :studentId", { studentId })
        .andWhere("subject.id = :subjectId", { subjectId })
        .orderBy("a.recordedAt", "DESC")
        .getMany();
      return Ok(attendances);
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Attendance[]>> {
    try {
      const attendances = await this.repo
        .createQueryBuilder("a")
        .innerJoinAndSelect("a.student", "student")
        .innerJoinAndSelect("a.session", "session")
        .innerJoin("session.subject", "subject")
        .where("subject.id = :subjectId", { subjectId })
        .orderBy("a.recordedAt", "DESC")
        .getMany();
      return Ok(attendances);
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>> {
    try {
      const attendance = await this.repo
        .createQueryBuilder("a")
        .where("a.student_id = :studentId AND a.session_id = :sessionId", { studentId, sessionId })
        .getOne();
      return Ok(attendance);
    } catch {
      return Err("Greška pri proveri prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Attendance | null>> {
    try {
      const attendance = await this.repo.findOne({ 
        where: { id }, 
        relations: ["student", "session", "session.subject"] 
      });
      return Ok(attendance);
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.repo.delete({ id });
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>> {
    try {
      const count = await this.repo
        .createQueryBuilder("a")
        .innerJoin("a.session", "s")
        .where("a.student_id = :studentId", { studentId })
        .andWhere("s.subject_id = :subjectId", { subjectId })
        .getCount();
      return Ok(count);
    } catch {
      return Err("Greška pri brojanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(student: Student, session: Session): Promise<Result<Attendance>> {
    try {
      const attendance = this.repo.create({ student, session });
      const saved = await this.repo.save(attendance);
      return Ok(saved);
    } catch {
      return Err("Greška pri čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}