import { DataSource, Repository } from "typeorm";
import { Session } from "../../../Domain/models/Session";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { SessionType } from "../../../types";

export class SessionBaseRepository implements ISessionBaseRepository {
  private readonly repo: Repository<Session>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Session);
  }

  async findActiveBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const sessions = await this.repo
        .createQueryBuilder("s")
        .leftJoinAndSelect("s.subject", "subject")
        .where("s.subject_id = :subjectId", { subjectId })
        .andWhere("s.isActive = true")
        .andWhere("s.qrExpiresAt > NOW()")
        .orderBy("s.sessionNumber", "ASC")
        .addOrderBy("s.sessionType", "ASC")
        .getMany();
      return Ok(sessions);
    } catch {
      return Err("Greška pri učitavanju aktivnih termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      return Ok(await this.repo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC", sessionType: "ASC" },
        relations: ["subject"],
      }));
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Session | null>> {
    try {
      const session = await this.repo
        .createQueryBuilder("s")
        .leftJoinAndSelect("s.subject", "subject")
        .where("s.id = :id", { id })
        .getOne();
      return Ok(session);
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * The natural key for a session is (sessionNumber, subject, sessionType).
   * Scoping by all three prevents "Termin 1 Predavanja" from colliding with
   * "Termin 1 Računarske vežbe".
   */
  async findByNumberSubjectAndType(
    sessionNumber: number,
    subjectId: number,
    sessionType: SessionType,
  ): Promise<Result<Session | null>> {
    try {
      return Ok(await this.repo.findOne({
        where: { sessionNumber, sessionType, subject: { id: subjectId } },
        relations: ["subject"],
      }));
    } catch {
      return Err("Greška pri pretrazi termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Deactivate only sessions matching all three parts of the natural key.
   * Other session types with the same number are left untouched.
   */
  async deactivateByNumberSubjectAndType(
    sessionNumber: number,
    subjectId: number,
    sessionType: SessionType,
  ): Promise<Result<void>> {
    try {
      await this.repo
        .createQueryBuilder()
        .update(Session)
        .set({ isActive: false })
        .where(
          "sessionNumber = :sessionNumber AND subject_id = :subjectId AND sessionType = :sessionType",
          { sessionNumber, subjectId, sessionType },
        )
        .execute();
      return Ok(undefined);
    } catch {
      return Err("Greška pri deaktivaciji termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(session: Partial<Session>): Promise<Result<Session>> {
    try {
      return Ok(await this.repo.save(this.repo.create(session)));
    } catch {
      return Err("Greška pri čuvanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(session: Session): Promise<Result<Session>> {
    try {
      return Ok(await this.repo.save(session));
    } catch {
      return Err("Greška pri ažuriranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySubject(subjectId: number): Promise<Result<number>> {
    try {
      return Ok(await this.repo.count({ where: { subject: { id: subjectId } } }));
    } catch {
      return Err("Greška pri brojanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.repo.delete(id);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}