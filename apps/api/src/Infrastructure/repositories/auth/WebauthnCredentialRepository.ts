import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { webauthnCredentials } from "../../db/schema";
import type { UserRole } from "../../../Domain/types";
import type { WebauthnCredential } from "../../../Domain/models/WebauthnCredential";
import type {
  IWebauthnCredentialRepository, NewWebauthnCredential,
} from "../../../Domain/repositories/auth/IWebauthnCredentialRepository";

type CredentialRow = typeof webauthnCredentials.$inferSelect;

function rowToCredential(row: CredentialRow): WebauthnCredential {
  return {
    id: row.id,
    userId: row.userId,
    role: row.role as UserRole,
    credentialId: row.credentialId,
    publicKey: row.publicKey,
    counter: Number(row.counter),
    aaguid: row.aaguid ?? null,
    label: row.label,
    deviceType: row.deviceType ?? null,
    backedUp: row.backedUp,
    // Stored comma-separated rather than as a Postgres array: the value is an opaque browser hint
    // that is only ever written whole and read whole, so an array column would buy nothing.
    transports: row.transports ? row.transports.split(",").filter(Boolean) : [],
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt ?? null,
  };
}

export class WebauthnCredentialRepository implements IWebauthnCredentialRepository {
  constructor(private readonly db: Db) {}

  async findByUser(userId: number, role: UserRole): Promise<WebauthnCredential[]> {
    const rows = await this.db.select().from(webauthnCredentials)
      .where(and(eq(webauthnCredentials.userId, userId), eq(webauthnCredentials.role, role)))
      .orderBy(webauthnCredentials.createdAt);
    return rows.map(rowToCredential);
  }

  async findByCredentialId(credentialId: string): Promise<WebauthnCredential | null> {
    const [row] = await this.db.select().from(webauthnCredentials)
      .where(eq(webauthnCredentials.credentialId, credentialId))
      .limit(1);
    return row ? rowToCredential(row) : null;
  }

  async create(credential: NewWebauthnCredential): Promise<WebauthnCredential> {
    const [row] = await this.db.insert(webauthnCredentials).values({
      userId: credential.userId,
      role: credential.role,
      credentialId: credential.credentialId,
      publicKey: credential.publicKey,
      counter: credential.counter,
      aaguid: credential.aaguid,
      label: credential.label,
      deviceType: credential.deviceType,
      backedUp: credential.backedUp,
      transports: credential.transports.length > 0 ? credential.transports.join(",") : null,
    }).returning();
    return rowToCredential(row);
  }

  async updateCounter(id: number, counter: number, lastUsedAt: Date): Promise<void> {
    await this.db.update(webauthnCredentials)
      .set({ counter, lastUsedAt })
      .where(eq(webauthnCredentials.id, id));
  }

  async deleteById(id: number, userId: number, role: UserRole): Promise<boolean> {
    const deleted = await this.db.delete(webauthnCredentials)
      .where(and(
        eq(webauthnCredentials.id, id),
        eq(webauthnCredentials.userId, userId),
        eq(webauthnCredentials.role, role),
      ))
      .returning({ id: webauthnCredentials.id });
    return deleted.length > 0;
  }

  async deleteForUser(userId: number, role: UserRole): Promise<number> {
    const deleted = await this.db.delete(webauthnCredentials)
      .where(and(eq(webauthnCredentials.userId, userId), eq(webauthnCredentials.role, role)))
      .returning({ id: webauthnCredentials.id });
    return deleted.length;
  }

  async countForUser(userId: number, role: UserRole): Promise<number> {
    const [row] = await this.db.select({ n: sql<number>`count(*)::int` })
      .from(webauthnCredentials)
      .where(and(eq(webauthnCredentials.userId, userId), eq(webauthnCredentials.role, role)));
    return row?.n ?? 0;
  }
}
