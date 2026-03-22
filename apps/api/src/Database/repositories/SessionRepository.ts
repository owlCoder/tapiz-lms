import { AppDataSource } from "../../config/database";
import { Session } from "../../entities/Session";
import { ISessionRepository } from "../../Domain/repositories/ISessionRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class SessionRepository implements ISessionRepository {
  private get repo() {
    return AppDataSource.getRepository(Session);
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
        .getMany();
      return Ok(sessions);
    } catch (e) {
      return Err("Greška pri učitavanju aktivnih termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Session[]>> {
    try {
      const sessions = await this.repo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
        // Explicit join — no eager loading
        relations: ["subject"],
      });
      return Ok(sessions);
    } catch (e) {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Session | null>> {
    try {
      // Use QueryBuilder to load subject in ONE query — avoids multiple round-trips
      const session = await this.repo
        .createQueryBuilder("s")
        .leftJoinAndSelect("s.subject", "subject")
        .where("s.id = :id", { id })
        .getOne();
      return Ok(session);
    } catch (e) {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByNumberAndSubject(sessionNumber: number, subjectId: number): Promise<Result<Session | null>> {
    try {
      const session = await this.repo.findOne({
        where: { sessionNumber, subject: { id: subjectId } },
        relations: ["subject"],
      });
      return Ok(session);
    } catch (e) {
      return Err("Greška pri pretrazi termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deactivateByNumberAndSubject(sessionNumber: number, subjectId: number): Promise<Result<void>> {
    try {
      await this.repo
        .createQueryBuilder()
        .update(Session)
        .set({ isActive: false })
        .where("sessionNumber = :sessionNumber AND subject_id = :subjectId", { sessionNumber, subjectId })
        .execute();
      return Ok(undefined);
    } catch (e) {
      return Err("Greška pri deaktivaciji termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(session: Partial<Session>): Promise<Result<Session>> {
    try {
      const entity = this.repo.create(session);
      return Ok(await this.repo.save(entity));
    } catch (e) {
      return Err("Greška pri čuvanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(session: Session): Promise<Result<Session>> {
    try {
      return Ok(await this.repo.save(session));
    } catch (e) {
      return Err("Greška pri ažuriranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySubject(subjectId: number): Promise<Result<number>> {
    try {
      const count = await this.repo.count({ where: { subject: { id: subjectId } } });
      return Ok(count);
    } catch (e) {
      return Err("Greška pri brojanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
