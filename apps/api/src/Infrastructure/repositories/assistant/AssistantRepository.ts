import { eq, asc, like, or, and, sql, SQL } from "drizzle-orm";
import { PageQuery, PageResult } from "../../../shared/pagination";
import type { Db } from "../../db/index";
import { assistants } from "../../db/schema";
import { Assistant } from "../../../Domain/models/Assistant";
import {
  AssistantEmailPreferences, AssistantEmailPreferencesUpdate, IAssistantRepository
} from "../../../Domain/repositories/assistant/IAssistantRepository";
import { toDigestCadence } from "../../../Domain/models/DigestCadence";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";
import { InstitutionLinkDto } from "../../../Domain/dto/common/InstitutionLinkDto";
import { getAppLogger } from "../../logging/appLogger";
import { rowToAssistant } from "../shared/domainRowMappers";
import { repoTry } from "../repoTry";
import { hasUpdateValues, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class AssistantRepository implements IAssistantRepository {
  constructor(private readonly db: Db) {}

  async findByEmail(email: string): Promise<Result<Assistant | null>> {
    try {
      const rows = await this.db.select().from(assistants).where(eq(assistants.email, email)).limit(1);
      return Ok(rows[0] ? rowToAssistant(rows[0]) : null);
    } catch (err) {
      getAppLogger().error("[AssistantRepository.findByEmail]", err);
      getAppLogger().error("[AssistantRepository.findByEmail]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    return repoTry("AssistantRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ id: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName, email: assistants.email })
        .from(assistants)
        .where(eq(assistants.isActive, true))
        .orderBy(asc(assistants.lastName), asc(assistants.id));
      return rows;
    });
  }

  findWeeklyDigestRecipients(): Promise<Result<Pick<Assistant, "id" | "email">[]>> {
    return repoTry("AssistantRepository.findWeeklyDigestRecipients", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ id: assistants.id, email: assistants.email })
        .from(assistants)
        .where(and(eq(assistants.isActive, true), eq(assistants.weeklyDigestEmailEnabled, true)));
      return rows;
    });
  }

  async findById(id: number): Promise<Result<Assistant>> {
    try {
      const rows = await this.db.select().from(assistants).where(eq(assistants.id, id)).limit(1);
      if (!rows[0]) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
      return Ok(rowToAssistant(rows[0]));
    } catch (err) {
      getAppLogger().error("[AssistantRepository.findById]", err);
      getAppLogger().error("[AssistantRepository.findById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  save(data: Partial<Assistant>): Promise<Result<Assistant>> {
    return repoTry("AssistantRepository.save", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, assistants, data as typeof assistants.$inferInsert);
      return rowToAssistant(row);
    });
  }

  update(assistant: Assistant): Promise<Result<Assistant>> {
    return repoTry("AssistantRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      // The primary key selects the row and must not be in the SET (updateAndReturn refuses it).
      const { id, ...fields } = assistant;
      const [row] = await updateAndReturn(this.db, assistants,
        fields as Partial<typeof assistants.$inferInsert>, eq(assistants.id, id));
      return rowToAssistant(row);
    });
  }

  async updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    try {
      await this.db.update(assistants).set({ lastLoginAt }).where(eq(assistants.id, id));
      return Ok(undefined);
    } catch (err) {
      // Best-effort timestamp; a failure here must not read as a hard error.
      getAppLogger().warn("[AssistantRepository.updateLastLogin]", err);
      getAppLogger().error("[AssistantRepository.updateLastLogin]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>> {
    return repoTry("AssistantRepository.updateTwoFactor", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(assistants).set({ twoFactorEnabled: enabled }).where(eq(assistants.id, id));
      return;
    });
  }

  updateEmailPreferences(id: number, data: AssistantEmailPreferencesUpdate): Promise<Result<void>> {
    return repoTry("AssistantRepository.updateEmailPreferences", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(data)) await this.db.update(assistants).set(data).where(eq(assistants.id, id));
      return;
    });
  }

  getEmailPreferences(id: number): Promise<Result<AssistantEmailPreferences | null>> {
    return repoTry("AssistantRepository.getEmailPreferences", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({
          sessionSummaryEmailEnabled: assistants.sessionSummaryEmailEnabled,
          weeklyDigestEmailEnabled: assistants.weeklyDigestEmailEnabled,
          digestCadence: assistants.digestCadence,
        })
        .from(assistants).where(eq(assistants.id, id)).limit(1);
      const row = rows[0];
      if (!row) return null;
      // `digestCadence` is a plain varchar to Drizzle; narrow it, defaulting anything unexpected to
      // 'off' so a stray value sends no mail rather than throwing.
      return { ...row, digestCadence: toDigestCadence(row.digestCadence) };
    });
  }

  getIdleLockMinutes(id: number): Promise<Result<number | null>> {
    return repoTry("AssistantRepository.getIdleLockMinutes", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ minutes: assistants.idleLockMinutes })
        .from(assistants).where(eq(assistants.id, id)).limit(1);
      return rows[0]?.minutes ?? null;
    });
  }

  updateIdleLockMinutes(id: number, minutes: number): Promise<Result<void>> {
    return repoTry("AssistantRepository.updateIdleLockMinutes", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(assistants).set({ idleLockMinutes: minutes }).where(eq(assistants.id, id));
    });
  }

  deactivate(id: number): Promise<Result<void>> {
    return repoTry("AssistantRepository.deactivate", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(assistants).set({ isActive: false }).where(eq(assistants.id, id));
      return;
    });
  }

  findAllPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number): Promise<Result<PageResult<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "facultyId" | "universityId">>>> {
    return repoTry("AssistantRepository.findAllPaged", MessageCode.INTERNAL_ERROR, async () => {
      const conditions: SQL[] = [];
      if (universityId) conditions.push(eq(assistants.universityId, universityId));
      if (facultyId) conditions.push(eq(assistants.facultyId, facultyId));
      if (search) conditions.push(or(
        like(sql`lower(${assistants.firstName})`, `%${search.toLowerCase()}%`),
        like(sql`lower(${assistants.lastName})`, `%${search.toLowerCase()}%`),
        like(sql`lower(${assistants.email})`, `%${search.toLowerCase()}%`),
      )!);
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: sql<number>`count(*)` }).from(assistants).where(where),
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
          .orderBy(asc(assistants.lastName), asc(assistants.id))
          .limit(query.limit)
          .offset((query.page - 1) * query.limit),
      ]);

      return { data: rows, total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) };
    });
  }

  findByFaculty(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>> {
    return repoTry("AssistantRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ id: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName, email: assistants.email, isActive: assistants.isActive, departmentId: assistants.departmentId, chairId: assistants.chairId })
        .from(assistants)
        .where(eq(assistants.facultyId, facultyId))
        .orderBy(asc(assistants.lastName), asc(assistants.id));
      return rows;
    });
  }

  updateInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>> {
    return repoTry("AssistantRepository.updateInstitution", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(data)) await this.db.update(assistants).set(data).where(eq(assistants.id, id));
      return;
    });
  }

  getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    return repoTry("AssistantRepository.getProfile", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ email: assistants.email, firstName: assistants.firstName, lastName: assistants.lastName, lastLoginAt: assistants.lastLoginAt, createdAt: assistants.createdAt })
        .from(assistants).where(eq(assistants.id, id)).limit(1);
      return rows[0] ?? null;
    });
  }
}
