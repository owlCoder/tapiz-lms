// One emulated Vercel function instance. Spawned by vercelEmulator.ts with an IPC channel; never
// run directly. Loads the compiled entry (dist/api/index.js) exactly as @vercel/node does, provides
// the request context that @vercel/functions' waitUntil reads, and reports to the parent when an
// invocation has fully ended (response sent AND every waitUntil promise settled). Only then may the
// parent freeze this process, which is what Vercel does to a sandbox between invocations.
import { AsyncLocalStorage } from "node:async_hooks";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { performance } from "node:perf_hooks";

const bootStarted = performance.now();
const contextStore = new AsyncLocalStorage();
globalThis[Symbol.for("@vercel/request-context")] = { get: () => contextStore.getStore() ?? {} };

const require = createRequire(import.meta.url);
const entry = require(process.env.EMU_ENTRY);
const handler = entry.default ?? entry;

const server = createServer((req, res) => {
  const invocationId = String(req.headers["x-emu-invocation"] ?? "");
  const pending = [];
  const context = {
    waitUntil: (promise) => { pending.push(Promise.resolve(promise).catch(() => {})); },
    headers: req.headers,
  };
  let finished = false;
  const settle = async (error) => {
    if (finished) return;
    finished = true;
    // Promises registered during waitUntil can register more; drain until stable.
    for (let seen = 0; seen < pending.length;) {
      const batch = pending.slice(seen);
      seen = pending.length;
      await Promise.allSettled(batch);
    }
    process.send?.({ type: "invocation-end", invocationId, error: error ? String(error) : undefined });
  };
  res.on("finish", () => { void settle(); });
  res.on("close", () => { if (!res.writableFinished) void settle("response closed early"); });
  contextStore.run(context, () => {
    Promise.resolve(handler(req, res)).catch((error) => {
      if (!res.headersSent) res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { code: "FUNCTION_INVOCATION_FAILED" } }));
      void settle(error);
    });
  });
});
server.keepAliveTimeout = 0;
server.listen(0, "127.0.0.1", () => {
  const address = server.address();
  process.send?.({ type: "ready", port: address.port, bootMs: Math.round(performance.now() - bootStarted) });
});
