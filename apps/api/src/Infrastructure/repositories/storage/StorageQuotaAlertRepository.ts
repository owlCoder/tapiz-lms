import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { storageQuotaAlerts } from "../../db/schema";
import { type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type {
  IStorageQuotaAlertRepository,
  StorageQuotaAlertState,
} from "../../../Domain/repositories/storage/IStorageQuotaAlertRepository";
import { repoTry } from "../repoTry";

export class StorageQuotaAlertRepository implements IStorageQuotaAlertRepository {
  constructor(private readonly db: Db) {}

  getLastState(scope: string): Promise<Result<StorageQuotaAlertState | null>> {
    return repoTry("StorageQuotaAlertRepository.getLastState", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(storageQuotaAlerts).where(eq(storageQuotaAlerts.scope, scope)).limit(1);
      return (rows[0]?.lastState as StorageQuotaAlertState | undefined) ?? null;
    });
  }

  setLastState(scope: string, state: StorageQuotaAlertState): Promise<Result<void>> {
    return repoTry("StorageQuotaAlertRepository.setLastState", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(storageQuotaAlerts)
        .values({ scope, lastState: state, lastAlertedAt: new Date() })
        .onConflictDoUpdate({
          target: storageQuotaAlerts.scope,
          set: { lastState: state, lastAlertedAt: new Date() },
        });
      return;
    });
  }
}
