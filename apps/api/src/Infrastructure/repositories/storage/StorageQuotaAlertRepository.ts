import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { storageQuotaAlerts } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import type {
  IStorageQuotaAlertRepository,
  StorageQuotaAlertState,
} from "../../../Domain/repositories/storage/IStorageQuotaAlertRepository";

export class StorageQuotaAlertRepository implements IStorageQuotaAlertRepository {
  constructor(private readonly db: Db) {}

  async getLastState(scope: string): Promise<Result<StorageQuotaAlertState | null>> {
    try {
      const rows = await this.db.select().from(storageQuotaAlerts).where(eq(storageQuotaAlerts.scope, scope)).limit(1);
      return Ok((rows[0]?.lastState as StorageQuotaAlertState | undefined) ?? null);
    } catch {
      return Err("Greška pri učitavanju stanja upozorenja o skladištu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setLastState(scope: string, state: StorageQuotaAlertState): Promise<Result<void>> {
    try {
      await this.db.insert(storageQuotaAlerts)
        .values({ scope, lastState: state, lastAlertedAt: new Date() })
        .onConflictDoUpdate({
          target: storageQuotaAlerts.scope,
          set: { lastState: state, lastAlertedAt: new Date() },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju stanja upozorenja o skladištu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
