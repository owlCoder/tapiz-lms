import "dotenv/config";

import type { IncomingMessage, ServerResponse } from "http";
import { Readable } from "stream";
import type { Hono } from "hono";
import { bootstrapTelemetry, reportBootFailure } from "../src/Infrastructure/logging/bootstrapTelemetry";

// Start telemetry before the application module is touched. `../src/app` is loaded
// lazily below rather than with a static import so that a top-level throw during its
// evaluation (e.g. a missing required env var in shared/config.ts) is catchable here
// instead of killing this module too — that failure mode is why the API could return
// 500 on every route without a single event reaching Sentinel.
void bootstrapTelemetry();

export const config = {
  runtime: "nodejs",
  api: { bodyParser: false },
};

let appPromise: Promise<Hono> | null = null;

/** Loads the Hono app once per instance. Rejections are handled by the caller. */
function loadApp(): Promise<Hono> {
  appPromise ??= import("../src/app.js").then((mod) => mod.app);
  return appPromise;
}

/**
 * A boot crash repeats on every cold start, so an unguarded capture would flood
 * Sentinel with one duplicate per invocation. Report the first occurrence per
 * instance; the SDK's own fingerprinting groups whatever still gets through.
 */
let bootFailureReported = false;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  let app: Hono;
  try {
    app = await loadApp();
  } catch (error) {
    // Retry the import on the next invocation — the failure may be environmental
    // (a missing env var fixed in the dashboard) rather than a permanent code fault.
    appPromise = null;

    if (!bootFailureReported) {
      bootFailureReported = true;
      await reportBootFailure(error, {
        context: { route: req.url ?? "unknown", method: req.method ?? "unknown", status: 503 },
      });
    }

    res.writeHead(503, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({
      error: { code: "SERVICE_UNAVAILABLE", message: "Servis trenutno nije dostupan." },
    }));
    return;
  }

  return bridge(app, req, res);
}

async function bridge(app: Hono, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const proto = (req.headers["x-forwarded-proto"] as string) ?? "https";
  const host = req.headers.host ?? "localhost";
  const url = `${proto}://${host}${req.url}`;

  const body = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }

  const method = req.method ?? "GET";
  const webReq = new Request(url, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : new Uint8Array(body),
  });

  const webRes = await app.fetch(webReq);
  // Must run before the response is written: Vercel freezes the instance once it is sent, and a
  // frozen instance would otherwise keep its Postgres connection (see releaseIdleDbConnections).
  // Imported lazily like the app itself (same module instance, already loaded by app.fetch), so a
  // boot-time throw stays catchable in the handler above.
  const { releaseIdleDbConnections } = await import("../src/Infrastructure/db/index.js");
  await releaseIdleDbConnections();
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));

  if (!webRes.body) {
    res.end();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    // DOM ReadableStream vs node:stream/web ReadableStream — structurally identical at runtime.
    const stream = Readable.fromWeb(webRes.body as unknown as import("node:stream/web").ReadableStream<Uint8Array>);
    stream.on("error", reject);
    res.on("error", reject);
    res.on("finish", resolve);
    stream.pipe(res);
  });
}
