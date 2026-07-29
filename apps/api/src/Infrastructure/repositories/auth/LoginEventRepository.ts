import { and, desc, eq, lt, gte } from "drizzle-orm";
import type { Db } from "../../db/index";
import { loginEvents } from "../../db/schema";
import type { UserRole } from "../../../Domain/types";
import type { LoginEvent, LoginMethod } from "../../../Domain/models/LoginEvent";
import type {
  ILoginEventRepository, NewLoginEvent, KnownLoginFingerprint,
} from "../../../Domain/repositories/auth/ILoginEventRepository";

type LoginEventDbRow = typeof loginEvents.$inferSelect;

function rowToEvent(row: LoginEventDbRow): LoginEvent {
  return {
    id: row.id,
    userId: row.userId,
    role: row.role,
    ipPrefix: row.ipPrefix ?? null,
    device: row.device ?? null,
    method: row.method as LoginMethod,
    isNewDevice: row.isNewDevice,
    notifiedAt: row.notifiedAt ?? null,
    createdAt: row.createdAt,
  };
}

export class LoginEventRepository implements ILoginEventRepository {
  constructor(private readonly db: Db) {}

  async findRecentFingerprints(
    userId: number, role: UserRole, since: Date, limit: number,
  ): Promise<KnownLoginFingerprint[]> {
    // DISTINCT in the database rather than de-duplicating in JS: a daily user accumulates one row
    // per sign-in, and this runs on the login path.
    const rows = await this.db
      .selectDistinct({ ipPrefix: loginEvents.ipPrefix, device: loginEvents.device })
      .from(loginEvents)
      .where(and(
        eq(loginEvents.userId, userId),
        eq(loginEvents.role, role),
        gte(loginEvents.createdAt, since),
      ))
      .limit(limit);
    return rows.map((r) => ({ ipPrefix: r.ipPrefix ?? null, device: r.device ?? null }));
  }

  async create(event: NewLoginEvent): Promise<LoginEvent> {
    const [row] = await this.db.insert(loginEvents).values({
      userId: event.userId,
      role: event.role,
      ipPrefix: event.ipPrefix,
      device: event.device,
      method: event.method,
      isNewDevice: event.isNewDevice,
    }).returning();
    return rowToEvent(row);
  }

  async markNotified(id: number, notifiedAt: Date): Promise<void> {
    await this.db.update(loginEvents).set({ notifiedAt }).where(eq(loginEvents.id, id));
  }

  async findRecentForUser(userId: number, role: UserRole, limit: number): Promise<LoginEvent[]> {
    const rows = await this.db.select().from(loginEvents)
      .where(and(eq(loginEvents.userId, userId), eq(loginEvents.role, role)))
      .orderBy(desc(loginEvents.createdAt))
      .limit(limit);
    return rows.map(rowToEvent);
  }

  async deleteOlderThan(cutoff: Date): Promise<number> {
    const deleted = await this.db.delete(loginEvents)
      .where(lt(loginEvents.createdAt, cutoff))
      .returning({ id: loginEvents.id });
    return deleted.length;
  }

  async deleteForUser(userId: number, role: UserRole): Promise<number> {
    const deleted = await this.db.delete(loginEvents)
      .where(and(eq(loginEvents.userId, userId), eq(loginEvents.role, role)))
      .returning({ id: loginEvents.id });
    return deleted.length;
  }
}
