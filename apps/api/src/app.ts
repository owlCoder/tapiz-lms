import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { sql } from "drizzle-orm";
import { db } from "./Infrastructure/db/index";
import { buildContainer, startWorkers as startContainerWorkers } from "./Infrastructure/di/container";
import type { QuizSubmitFlushService } from "./Infrastructure/cache/quizSubmitFlush";
import { errorHandler } from "./presentation/middleware/errorHandler";
import { correlationId } from "./presentation/middleware/correlationId";
import { initTelemetry } from "./Infrastructure/logging/telemetry";
import { swaggerUI } from "@hono/swagger-ui";
import { buildSwaggerDocsHtml } from "./presentation/docsSwagger";
import { buildOpenApiDocument } from "./presentation/openapi/buildOpenApiDocument";
import { resolveAllowedOrigins } from "./shared/config";
import { getReadyValkeyClient } from "./Infrastructure/cache/valkeyClient";
import { MessageCode } from "./shared/errorCode";
import { structuredError } from "./shared/result";

const API_VERSION = process.env.API_VERSION?.trim() || "dev";

/**
 * Timetable + resource booking are switched off for this release. Their 15 tables are deliberately
 * NOT in production (see sql/migrations/2026-07-26_pre_deploy_prod.sql, PART C), so every query
 * these routers issue would fail with `relation "..." does not exist` — a 500 leaking a Postgres
 * error, on endpoints reachable by any authenticated user (e.g. GET /timetable/my-timetable).
 *
 * The web UI already hides them (`disabled: true` in navConfig + DisabledFeatureRoute), but UI
 * gating does not stop a direct HTTP call, and the Android SDK ships the same generated operations.
 * So the switch has to exist server-side too: 503 SERVICE_UNAVAILABLE is the honest answer — the
 * feature exists and is coming back, it just is not deployed yet.
 *
 * Set TIMETABLE_ENABLED=true once PART C (2026-07-26_timetable_deferred.sql) has been applied.
 */
const TIMETABLE_ENABLED = process.env.TIMETABLE_ENABLED === "true";
let quizSubmitFlushForWorkers: QuizSubmitFlushService | null = null;

function featureUnavailable(): Hono {
  const r = new Hono();
  r.all("*", (c) => c.json({
    ...structuredError(MessageCode.SERVICE_UNAVAILABLE),
    requestId: c.get("correlationId"),
  }, 503));
  return r;
}

export function registerRoutes(app: Hono, db: Parameters<typeof buildContainer>[0]): void {
  const { routers, planDefinitionService, quizSubmitFlush } = buildContainer(db);
  quizSubmitFlushForWorkers = quizSubmitFlush;

  app.use("*", (c, next) => {
    c.set("planDefinitionService", planDefinitionService);
    return next();
  });

  app.route("/auth", routers.auth);
  app.route("/sessions", routers.session);
  app.route("/attendance", routers.attendance);
  app.route("/students", routers.student);
  app.route("/subjects", routers.subject);
  app.route("/notifications", routers.notification);
  app.route("/reports", routers.report);
  app.route("/reports", routers.weeklyDigestCron);
  app.route("/reports", routers.digestCron);
  app.route("/assistants", routers.assistant);
  app.route("/score-sheets", routers.scoreSheet);
  app.route("/forms", routers.form);
  app.route("/posts", routers.post);
  app.route("/materials", routers.material);
  app.route("/public/materials", routers.publicMaterial);
  app.route("/flashcards", routers.flashcard);
  app.route("/published-flashcards", routers.publishedFlashcard);
  app.route("/public/flashcard-sets", routers.publicFlashcard);
  app.route("/knowledge", routers.knowledge);
  app.route("/institutions", routers.institution);
  app.route("/admin/licenses", routers.adminLicenses);
  app.route("/admin/plans", routers.adminPlans);
  app.route("/admin/billing", routers.billing);
  app.route("/billing", routers.billingUsageSnapshotCron);
  app.route("/admin", routers.admin);
  app.route("/admin", routers.departmentQuota);
  app.route("/admin", routers.studentImport);
  app.route("/faculty-manager", routers.facultyManager);
  app.route("/versions", routers.versionHistory);
  // Canonical public readiness alias — GET /api/health is dependency-aware and returns 503
  // when the database is unavailable. It remains public for mobile cold-start probes;
  // /api/health/live is the dependency-free liveness probe and /api/health/ready is the
  // detailed readiness probe.
  //
  // Also used by mobile clients (see android-admin's LoginViewModel/AdminAuthApi.warmUp)
  // as a pre-login warm-up ping to absorb Vercel cold-start latency before the user
  // submits credentials/TOTP code. A bare c.json() here only wakes the Node process —
  // it leaves the Valkey connection (lazyConnect: true) and DB pool cold, so the actual
  // first auth request (login/verify-2fa, both on the Valkey+DB path) still paid the
  // full connect cost, which could burn enough of the 2FA code's validity window to
  // make a just-typed, still-valid TOTP code get rejected. Touch both here, best-effort
  // and time-boxed, so they're warm by the time the real request lands.
  app.get("/health", async (c) => {
    const [valkeyResult, dbResult] = await Promise.allSettled([
      getReadyValkeyClient().then((client) => client.ping()),
      db.execute(sql`SELECT 1`),
    ]);
    const databaseReady = dbResult.status === "fulfilled";
    const cacheReady = valkeyResult.status === "fulfilled";
    return c.json({
      status: databaseReady ? (cacheReady ? "ok" : "degraded") : "unhealthy",
      service: "tapiz-rest-api",
      timestamp: new Date().toISOString(),
      dependencies: { database: databaseReady ? "connected" : "error", cache: cacheReady ? "connected" : "error" },
    }, databaseReady ? 200 : 503);
  });
  app.route("/health", routers.health);
  app.route("/maintenance", routers.maintenance);
  app.route("/retention", routers.retention);
  app.route("/storage", routers.storageQuotaAlert);
  app.route("/oauth", routers.oauth);
  app.route("/todos", routers.todos);
  app.route("/news", routers.news);
  app.route("/audit", routers.audit);
  app.route("/drafts", routers.draft);
  app.route("/office-hours", routers.officeHours);
  // Gated together: resource booking shares PART C's tables (rooms/resources/resource_bookings).
  app.route("/resource-booking", TIMETABLE_ENABLED ? routers.resourceBooking : featureUnavailable());
  app.route("/timetable", TIMETABLE_ENABLED ? routers.timetable : featureUnavailable());
  app.route("/activity-log", routers.activityLog);
  app.route("/documents", routers.documents);
  app.route("/document-folders", routers.documentFolders);
  app.route("/decks", routers.decks);
  app.route("/deck-folders", routers.deckFolders);
  app.route("/media-library", routers.mediaLibrary);
  app.route("/plans", routers.plans);
  app.route("/licenses", routers.licenses);
  app.route("/mailbox", routers.mailbox);
  app.route("/storage-settings", routers.storageSettings);
  app.route("/exams", routers.exams);
  app.route("/teams", routers.teams);
  app.route("/syllabus", routers.syllabus);
  app.route("/api-keys", routers.apiKeys);
  app.route("/api-contract-versions", routers.apiContracts);
  app.route("/api-key-subscriptions", routers.apiSubscriptions);
  app.route("/data-quality", routers.dataQuality);
  app.route("/api-usage", routers.apiUsage);
  app.route("/sis-sync", routers.sisSync);
  app.route("/webhooks", routers.webhooks);
  app.route("/integrations/v1", routers.integrations);
  app.route("/integration-catalog", routers.integrationCatalog);
  app.route("/agenda", routers.agenda);
  app.route("/course-preview", routers.coursePreview);
  app.route("/course-health", routers.courseHealth);
  app.route("/course-design", routers.courseDesign);
  app.route("/academic-calendar", routers.academicCalendar);
  app.route("/content-library", routers.contentLibrary);
  app.route("/release-calendar", routers.releaseCalendar);

  app.get("/openapi.json", (c) => {
    const reqUrl = new URL(c.req.url);
    const serverUrl = `${reqUrl.protocol}//${reqUrl.host}/api`;

    const doc = buildOpenApiDocument(API_VERSION, serverUrl);

    return c.json(doc);
  });

  const swaggerDocs = swaggerUI({
    title: `Tapiz REST API Docs v${API_VERSION}`,
    url: "/api/openapi.json",

    manuallySwaggerUIHtml: (asset) =>
      buildSwaggerDocsHtml(asset, API_VERSION),
  });

  app.get("/docs", swaggerDocs);

  app.get("/swagger", (c) =>
    c.redirect("/api/docs", 302),
  );
}

// Initialize error telemetry at module load so it runs in both the Node server
// and the Vercel serverless handler. No-op when TELEMETRY_URL is unset. Loads the
// ESM-only SDK via dynamic import; we don't await it here, the error handler
// guards on the SDK being ready.
//
// On Vercel `api/index.ts` has already called `bootstrapTelemetry()` before this
// module was imported (so that a top-level throw above is still reportable); this
// call covers the standalone Node server entrypoint, and is idempotent otherwise.
void initTelemetry();

const app = new Hono().basePath("/api");
app.use("*", correlationId);
app.use("*", secureHeaders());

const effectiveOrigins = resolveAllowedOrigins();
app.use("*", cors({
  origin: (origin) => effectiveOrigins.length === 0 ? null : (effectiveOrigins.includes(origin) ? origin : null),
  credentials: true,
  // Chrome caps preflight caching at 2h regardless of a larger value; without this,
  // hono/cors omits Access-Control-Max-Age and browsers default to ~5s, so nearly
  // every authenticated request pays a second OPTIONS invocation.
  maxAge: 7200,
}));

registerRoutes(app, db);
app.onError(errorHandler);

export function startWorkers(): void {
  if (!quizSubmitFlushForWorkers) throw new Error("Application routes are not registered");
  startContainerWorkers(quizSubmitFlushForWorkers);
}

export async function stopQuizSubmitWorker(): Promise<void> {
  await quizSubmitFlushForWorkers?.stopWorker();
}

export { app };
