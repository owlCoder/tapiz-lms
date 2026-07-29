import { eq, asc, ilike, or, and, sql, SQL } from "drizzle-orm";
import { PageQuery, PageResult } from "../../../shared/pagination";
import type { Db } from "../../db/index";
import { assistants } from "../../db/schema";
import { Assistant } from "../../../Domain/models/Assistant";
import {
  AssistantEmailPreferences,
  AssistantEmailPreferencesUpdate,
  IAssistantRepository,
} from "../../../Domain/repositories/assistant/IAssistantRepository";
import { toDigestCadence } from "../../../Domain/models/DigestCadence";
import { ErrorCode, MessageCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";
import { InstitutionLinkDto } from "../../../Domain/dto/common/InstitutionLinkDto";
import { getAppLogger } from "../../logging/appLogger";
import { rowToAssistant } from "../shared/domainRowMappers";

export class AssistantRepository implements IAssistantRepository {
  constructor(private readonly db: Db) {}

  async findByEmail(email: string): Promise<Result<Assistant | null>> {
    try {
      const rows = await this.db.select().from(assistants).where(eq(assistants.email, email)).limit(1);
      return Ok(rows[0] ? rowToAssistant(rows[0]) : null);
    } catch (err) {
      getAppLogger().error("[AssistantRepository.findByEmail]", err);
      return Err("Greška pri pretrazi asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    try {
      const rows = await this.db
        .select({ id: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName, email: assistants.email })
        .from(assistants)
        .where(eq(assistants.isActive, true))
        .orderBy(asc(assistants.lastName));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findWeeklyDigestRecipients(): Promise<Result<Pick<Assistant, "id" | "email">[]>> {
    try {
      const rows = await this.db
        .select({ id: assistants.id, email: assistants.email })
        .from(assistants)
        .where(and(eq(assistants.isActive, true), eq(assistants.weeklyDigestEmailEnabled, true)));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju primalaca nedeljnog izveštaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Assistant>> {
    try {
      const rows = await this.db.select().from(assistants).where(eq(assistants.id, id)).limit(1);
      if (!rows[0]) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
      return Ok(rowToAssistant(rows[0]));
    } catch (err) {
      getAppLogger().error("[AssistantRepository.findById]", err);
      return Err("Greška pri učitavanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(data: Partial<Assistant>): Promise<Result<Assistant>> {
    try {
      const [row] = await this.db.insert(assistants).values(data as typeof assistants.$inferInsert).returning();
      return Ok(rowToAssistant(row));
    } catch {
      return Err("Greška pri čuvanju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(assistant: Assistant): Promise<Result<Assistant>> {
    try {
      const [row] = await this.db
        .update(assistants)
        .set(assistant as Partial<typeof assistants.$inferInsert>)
        .where(eq(assistants.id, assistant.id))
        .returning();
      return Ok(rowToAssistant(row));
    } catch {
      return Err("Greška pri ažuriranju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set({ lastLoginAt }).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch (err) {
      // Best-effort timestamp; a failure here must not read as a hard error.
      getAppLogger().warn("[AssistantRepository.updateLastLogin]", err);
      return Err("Greška pri ažuriranju poslednje prijave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set({ twoFactorEnabled: enabled }).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju 2FA", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateEmailPreferences(id: number, data: AssistantEmailPreferencesUpdate): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set(data).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju podešavanja email obaveštenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getEmailPreferences(id: number): Promise<Result<AssistantEmailPreferences | null>> {
    try {
      const rows = await this.db
        .select({
          sessionSummaryEmailEnabled: assistants.sessionSummaryEmailEnabled,
          weeklyDigestEmailEnabled: assistants.weeklyDigestEmailEnabled,
          digestCadence: assistants.digestCadence,
        })
        .from(assistants).where(eq(assistants.id, id)).limit(1);
      const row = rows[0];
      if (!row) return Ok(null);
      // `digestCadence` is a plain varchar to Drizzle; narrow it, defaulting anything unexpected to
      // 'off' so a stray value sends no mail rather than throwing.
      return Ok({ ...row, digestCadence: toDigestCadence(row.digestCadence) });
    } catch {
      return Err("Greška pri učitavanju podešavanja email obaveštenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deactivate(id: number): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set({ isActive: false }).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri deaktivaciji asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "facultyId" | "universityId">>>> {
    try {
      const conditions: SQL[] = [];
      if (universityId) conditions.push(eq(assistants.universityId, universityId));
      if (facultyId) conditions.push(eq(assistants.facultyId, facultyId));
      if (search) conditions.push(or(
        ilike(assistants.firstName, `%${search}%`),
        ilike(assistants.lastName, `%${search}%`),
        ilike(assistants.email, `%${search}%`),
      )!);
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: sql<number>`count(*)::int` }).from(assistants).where(where),
        this.db.select({
          id: assistants.id,
          firstName: assistants.firstName,
          lastName: assistants.lastName,
          email: assistants.email,
          isActive: assistants.isActive,
          facultyId: assistants.facultyId,
          universityId: assistants.universityId,
        })
          .from(assistants)
          .where(where)
          .orderBy(asc(assistants.lastName))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ]);

      return Ok({ data: rows, total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) });
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByFaculty(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>> {
    try {
      const rows = await this.db
        .select({ id: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName, email: assistants.email, isActive: assistants.isActive, departmentId: assistants.departmentId, chairId: assistants.chairId })
        .from(assistants)
        .where(eq(assistants.facultyId, facultyId))
        .orderBy(asc(assistants.lastName));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set(data).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju institucionalne veze", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    try {
      const rows = await this.db
        .select({ email: assistants.email, firstName: assistants.firstName, lastName: assistants.lastName, lastLoginAt: assistants.lastLoginAt, createdAt: assistants.createdAt })
        .from(assistants).where(eq(assistants.id, id)).limit(1);
      return Ok(rows[0] ?? null);
    } catch {
      return Err("Greška pri učitavanju profila", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
