import { sql } from "drizzle-orm";
import type { Db } from "../db/index";
import { getValkeyClient } from "../cache/valkeyClient";
import { IntegrationHealthService } from "../../Application/services/system/IntegrationHealthService";
import { HttpIntegrationHealthProbe } from "./HttpIntegrationHealthProbe";
import { ValkeyHealthHistory } from "./ValkeyHealthHistory";
import {
  EXCEL_SERVICE_URL,
  INTEGRATION_HEALTH_TIMEOUT_MS,
  INTEGRATION_HEALTH_TTL_SECONDS,
  MAIL_SERVICE_URL,
  PDF_SERVICE_URL,
  STORAGE_SERVICE_URL,
} from "../../shared/config";
import { isFileStorageEnabled } from "../../shared/fileStorage";

export function createIntegrationHealthService(db: Db): IntegrationHealthService {
  return new IntegrationHealthService({
    probe: new HttpIntegrationHealthProbe({
      emailUrl: MAIL_SERVICE_URL,
      // Switched off reads as "not configured", which is also what the web app looks at.
      storageUrl: isFileStorageEnabled() ? STORAGE_SERVICE_URL : "",
      pdfUrl: PDF_SERVICE_URL,
      excelUrl: EXCEL_SERVICE_URL,
      timeoutMs: INTEGRATION_HEALTH_TIMEOUT_MS,
    }),
    checkDatabase: async () => {
      await db.execute(sql`SELECT 1`);
    },
    checkCache: async () => {
      await getValkeyClient().ping();
      return true;
    },
    history: new ValkeyHealthHistory(),
    timeoutMs: INTEGRATION_HEALTH_TIMEOUT_MS,
    ttlSeconds: INTEGRATION_HEALTH_TTL_SECONDS,
    staleAfterSeconds: INTEGRATION_HEALTH_TTL_SECONDS * 3,
  });
}
