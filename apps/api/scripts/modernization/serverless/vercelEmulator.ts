import { fork, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer, request as httpRequest, type IncomingMessage, type ServerResponse } from "node:http";
import { createServer as createTcpServer, connect, type Server, type Socket } from "node:net";
import { join, resolve } from "node:path";

/**
 * Local Vercel Serverless emulator for apps/api, for testing against production-shaped limits
 * (pair it with ops/local-mysql/compose.aiven-free.yaml). Serves the compiled Vercel entry
 * (dist/api/index.js) the way the platform does, which `npm run dev:local` (one long-lived Node
 * process with a 10-connection pool and in-process workers) never exercises:
 *
 * - every instance is its own process that boots cold on demand and handles `--concurrency`
 *   invocations at a time (default 30 = Fluid compute like production, 1 = classic Lambda),
 *   up to `--max-instances`;
 * - an instance is frozen (SIGSTOP) as soon as its invocations end: response sent and every
 *   `waitUntil` promise settled. Timers do not run while frozen; sockets stay open;
 * - an invocation that exceeds `--max-duration` (vercel.json: 60 s) gets a 504 and its instance is
 *   killed; request bodies over 4.5 MB get a 413, oversized responses are counted;
 * - idle frozen instances are evicted after `--idle-evict` seconds. Their MySQL connections are
 *   left open on the server side ("zombies"), like a sandbox that disappears without closing TCP,
 *   so they keep counting against max_connections until wait_timeout;
 * - `--prewarm N` boots N instances, loads the app in each, and freezes them before serving;
 * - each instance reaches MySQL and Valkey through its own TCP relay that adds `--db-rtt` /
 *   `--valkey-rtt` ms of round-trip latency and counts connections per instance. MySQL is
 *   reached over verified TLS with the local CA from ops/local-mysql/init-tls.mjs.
 *
 * Env comes from ops/local-mysql/api.env with production runtime identity (NODE_ENV=production,
 * VERCEL=1, RUNTIME_KIND=ACTIVE_WRITE_RUNTIME=serverless) and DB_POOL_MAX=1 like production.
 * Local stack only: refuses any non-loopback database or cache target.
 *
 *   npm run build --workspace=apps/api
 *   npm run local:serverless --workspace=apps/api -- [--concurrency 30] [--max-instances 40]
 *   curl -s localhost:3001/__emu/stats
 */
const apiRoot = resolve(__dirname, "../../..");
const repoRoot = resolve(apiRoot, "../..");
const MAX_BODY_BYTES = 4.5 * 1024 * 1024;

const argv = process.argv.slice(2);
const option = (name: string, fallback: number): number => {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 ? Number(argv[index + 1]) : fallback;
};
const settings = {
  port: option("port", 3001),
  // The production project runs with Fluid compute (read from the Vercel API 2026-10-21): one
  // instance serves many invocations at once. --concurrency 1 is classic one-request-per-instance.
  concurrency: option("concurrency", 30),
  maxInstances: option("max-instances", 40),
  maxDurationMs: option("max-duration", 60) * 1000,
  idleEvictMs: option("idle-evict", 300) * 1000,
  // Vercel fra1 to the Aiven services (DigitalOcean): a few ms. Override to taste.
  dbRttMs: option("db-rtt", 8),
  valkeyRttMs: option("valkey-rtt", 8),
  dbPoolMax: option("db-pool-max", 1),
  // Boot N instances before serving and freeze them. A mass cold start of dozens of processes
  // saturates this machine's CPU (each Vercel instance has its own vCPU), so prewarming separates
  // that local artifact from the database/cache limits being measured.
  prewarm: option("prewarm", 0),
  quiet: argv.includes("--quiet"),
};

function readEnvFile(path: string): Record<string, string> {
  return Object.fromEntries(readFileSync(path, "utf8").split("\n")
    .map((line) => /^([A-Z0-9_]+)=(.*)$/.exec(line)).filter((m): m is RegExpExecArray => m !== null)
    .map((m) => [m[1], m[2]]));
}
const apiEnvPath = join(repoRoot, "ops/local-mysql/api.env");
const baseEnv = readEnvFile(apiEnvPath);
if (baseEnv.TAPIZ_LOCAL_STACK !== "tapiz-mysql-local" || baseEnv.DB_HOST !== "127.0.0.1") {
  throw new Error("vercelEmulator runs only against the isolated local stack (ops/local-mysql/api.env).");
}
const valkeyTarget = new URL(baseEnv.VALKEY_URL);
if (!["127.0.0.1", "localhost"].includes(valkeyTarget.hostname)) throw new Error("VALKEY_URL must be loopback.");
const caPem = readFileSync(join(repoRoot, "ops/local-mysql/tls/ca.pem"), "utf8");
const entry = join(apiRoot, "dist/api/index.js");
readFileSync(entry); // fail early with ENOENT when the build is missing

const stats = {
  invocations: 0, coldStarts: 0, bootMsTotal: 0, bootMsMax: 0, queuedPeak: 0,
  timeouts504: 0, payloadTooLarge413: 0, oversizedResponses: 0, failed5xx: 0,
  frozeWithDbConnection: 0, evictions: 0, killedOnTimeout: 0,
  dbConnectionsOpenPeak: 0, zombieDbConnections: 0, instancesPeak: 0,
};

type Relay = { server: Server; port: number; open: Set<Socket> };
type Instance = {
  id: number; child: ChildProcess; port: number; ready: Promise<void>;
  active: number; frozen: boolean; evicted: boolean; lastUsed: number;
  db: Relay; valkey: Relay;
};
const instances = new Map<number, Instance>();
const zombies = new Set<Socket>();
let nextInstanceId = 1;
let nextInvocationId = 1;

const openDbConnections = () => [...instances.values()].reduce((sum, i) => sum + i.db.open.size, 0) + zombies.size;

/** TCP relay with symmetric added latency. Equal delays keep chunk order per direction. */
function startRelay(owner: () => Instance | undefined, targetPort: number, rttMs: number, isDb: boolean): Promise<Relay> {
  const open = new Set<Socket>();
  const oneWay = rttMs / 2;
  const forward = (from: Socket, to: Socket) => from.on("data", (chunk) => {
    if (oneWay <= 0) to.write(chunk);
    else setTimeout(() => { if (!to.destroyed) to.write(chunk); }, oneWay);
  });
  const server = createTcpServer((client) => {
    const upstream = connect(targetPort, "127.0.0.1");
    open.add(client);
    if (isDb) stats.dbConnectionsOpenPeak = Math.max(stats.dbConnectionsOpenPeak, openDbConnections());
    forward(client, upstream);
    forward(upstream, client);
    upstream.on("error", () => client.destroy());
    upstream.on("close", () => { client.destroy(); zombies.delete(upstream); });
    client.on("error", () => {});
    client.on("close", () => {
      open.delete(client);
      // An evicted sandbox vanishes without closing its TCP connections: keep the server side open.
      if (isDb && owner()?.evicted) {
        zombies.add(upstream);
        stats.zombieDbConnections = Math.max(stats.zombieDbConnections, zombies.size);
      } else {
        setTimeout(() => upstream.end(), oneWay);
      }
    });
  });
  return new Promise((resolveRelay) => server.listen(0, "127.0.0.1", () => {
    resolveRelay({ server, port: (server.address() as { port: number }).port, open });
  }));
}

async function spawnInstance(): Promise<Instance> {
  const id = nextInstanceId++;
  let instance: Instance | undefined;
  const db = await startRelay(() => instance, 13306, settings.dbRttMs, true);
  const valkey = await startRelay(() => instance, Number(valkeyTarget.port || 6379), settings.valkeyRttMs, false);
  const relayedValkey = new URL(baseEnv.VALKEY_URL);
  relayedValkey.port = String(valkey.port);
  const env: Record<string, string> = {
    ...baseEnv,
    PATH: process.env.PATH ?? "",
    DOTENV_CONFIG_PATH: apiEnvPath,
    NODE_ENV: "production",
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_REGION: "fra1",
    RUNTIME_KIND: "serverless",
    ACTIVE_WRITE_RUNTIME: "serverless",
    DB_PORT: String(db.port),
    DB_SSL: "true",
    DB_SSL_CA: caPem.replace(/\n/g, "\\n"),
    DB_POOL_MAX: String(settings.dbPoolMax),
    VALKEY_URL: relayedValkey.toString(),
    EMU_ENTRY: entry,
  };
  delete env.PORT;
  delete env.DOCS_PORT;
  const started = Date.now();
  // Vercel Hobby/Pro default: 2 GB memory. CPU cannot be capped per process on macOS.
  const child = fork(join(apiRoot, "scripts/modernization/serverless/instance.mjs"), [], {
    cwd: apiRoot, env, execArgv: ["--max-old-space-size=1792"], stdio: ["ignore", "pipe", "pipe", "ipc"],
  });
  const prefix = `[i${id}] `;
  const relayOutput = (stream: NodeJS.ReadableStream | null, sink: NodeJS.WriteStream, always: boolean) => {
    stream?.setEncoding("utf8");
    stream?.on("data", (text: string) => {
      if (settings.quiet && !always) return;
      sink.write(text.split("\n").filter(Boolean).map((line) => prefix + line).join("\n") + "\n");
    });
  };
  relayOutput(child.stdout, process.stdout, false);
  relayOutput(child.stderr, process.stderr, true);

  let markReady!: () => void;
  let failBoot!: (error: Error) => void;
  const ready = new Promise<void>((ok, fail) => { markReady = ok; failBoot = fail; });
  instance = { id, child, port: 0, ready, active: 0, frozen: false, evicted: false, lastUsed: Date.now(), db, valkey };
  const self = instance;
  child.on("message", (message: { type: string; port?: number; invocationId?: string }) => {
    if (message.type === "ready") {
      self.port = message.port!;
      const bootMs = Date.now() - started;
      stats.coldStarts++;
      stats.bootMsTotal += bootMs;
      stats.bootMsMax = Math.max(stats.bootMsMax, bootMs);
      markReady();
    } else if (message.type === "invocation-end") {
      invocationEnded(self, message.invocationId!);
    }
  });
  child.on("exit", (code, signal) => {
    failBoot(new Error(`instance ${id} exited during boot (${code ?? signal})`));
    if (!self.evicted) process.stderr.write(`[emu] instance ${id} crashed (${code ?? signal})\n`);
    // In-flight requests already got a 502 from the broken upstream; drop their timeout timers.
    for (const [invocationId, timed] of timers) {
      if (timed.instance === self) { clearTimeout(timed.timer); timers.delete(invocationId); }
    }
    retire(self);
    drainQueue();
  });
  instances.set(id, instance);
  stats.instancesPeak = Math.max(stats.instancesPeak, instances.size);
  return instance;
}

const timers = new Map<string, { timer: NodeJS.Timeout; instance: Instance }>();

function invocationEnded(instance: Instance, invocationId: string): void {
  const entry = timers.get(invocationId);
  if (!entry) return; // already handled by the timeout path
  clearTimeout(entry.timer);
  timers.delete(invocationId);
  instance.active--;
  instance.lastUsed = Date.now();
  if (instance.active === 0 && !instance.evicted) {
    instance.frozen = true;
    instance.child.kill("SIGSTOP");
    // The instance closes idle connections before it reports the end, but the FIN can reach the
    // relay after the IPC message. Whatever is still open a moment later is held while frozen.
    setTimeout(() => {
      if (instance.frozen && !instance.evicted && instance.db.open.size > 0) stats.frozeWithDbConnection++;
    }, 100).unref();
  }
  drainQueue();
}

function retire(instance: Instance): void {
  if (!instances.has(instance.id)) return;
  instances.delete(instance.id);
  instance.db.server.close();
  instance.valkey.server.close();
}

/** The sandbox disappears: kill the process; relays turn its open DB sockets into zombies. */
function evict(instance: Instance, reason: "idle" | "timeout"): void {
  if (instance.evicted) return;
  instance.evicted = true;
  if (reason === "idle") stats.evictions++;
  else stats.killedOnTimeout++;
  instance.child.kill("SIGKILL");
  retire(instance);
}

type Pending = { start: (instance: Instance) => void };
const queue: Pending[] = [];

function pickWarm(): Instance | undefined {
  let best: Instance | undefined;
  for (const instance of instances.values()) {
    if (instance.evicted || instance.port === 0 || instance.active >= settings.concurrency) continue;
    if (!best || instance.lastUsed > best.lastUsed) best = instance;
  }
  return best;
}

function drainQueue(): void {
  while (queue.length > 0) {
    const instance = pickWarm();
    if (!instance) break;
    instance.active++;
    queue.shift()!.start(instance);
  }
  while (queue.length > 0 && instances.size < settings.maxInstances) {
    const waiting = queue.shift()!;
    void spawnInstance().then(async (instance) => {
      instance.active++;
      await instance.ready;
      waiting.start(instance);
    }).catch(() => { queue.unshift(waiting); });
  }
}

function acquire(): Promise<Instance> {
  return new Promise((resolveInstance) => {
    queue.push({ start: resolveInstance });
    stats.queuedPeak = Math.max(stats.queuedPeak, queue.length);
    drainQueue();
  });
}

async function readBody(req: IncomingMessage): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  if (res.headersSent) { res.destroy(); return; }
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function invoke(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readBody(req);
  if (body === null) {
    stats.payloadTooLarge413++;
    sendJson(res, 413, { error: { code: "FUNCTION_PAYLOAD_TOO_LARGE" } });
    return;
  }
  const arrived = Date.now();
  const instance = await acquire();
  const waitMs = Date.now() - arrived;
  const invocationId = String(nextInvocationId++);
  stats.invocations++;
  if (instance.frozen) {
    instance.frozen = false;
    instance.child.kill("SIGCONT");
  }
  timers.set(invocationId, {
    instance,
    timer: setTimeout(() => {
      timers.delete(invocationId);
      stats.timeouts504++;
      sendJson(res, 504, { error: { code: "FUNCTION_INVOCATION_TIMEOUT" } });
      evict(instance, "timeout");
      drainQueue();
    }, settings.maxDurationMs),
  });

  const upstream = httpRequest({
    host: "127.0.0.1", port: instance.port, method: req.method, path: req.url,
    headers: { ...req.headers, "x-emu-invocation": invocationId, "x-forwarded-proto": "https", "content-length": String(body.length) },
  }, (upstreamRes) => {
    if ((upstreamRes.statusCode ?? 500) >= 500) stats.failed5xx++;
    if (res.headersSent) { upstreamRes.resume(); return; }
    // Hop-by-hop headers describe the emulator-to-instance hop, not the client connection.
    const { connection: _connection, "keep-alive": _keepAlive, "transfer-encoding": _encoding, ...headers } = upstreamRes.headers;
    // Where the time went: waiting for a free/booting instance vs. inside the function.
    res.writeHead(upstreamRes.statusCode ?? 502, { ...headers, "x-emu-instance": String(instance.id), "x-emu-wait-ms": String(waitMs) });
    let size = 0;
    upstreamRes.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES && size - chunk.length <= MAX_BODY_BYTES) {
        stats.oversizedResponses++;
        process.stderr.write(`[emu] response over 4.5 MB (Vercel rejects it): ${req.method} ${req.url}\n`);
      }
    });
    upstreamRes.pipe(res);
  });
  upstream.on("error", () => sendJson(res, 502, { error: { code: "NO_RESPONSE_FROM_FUNCTION" } }));
  upstream.end(body);
}

const server = createServer((req, res) => {
  if (req.url === "/__emu/stats") {
    const list = [...instances.values()].map((i) => ({
      id: i.id, active: i.active, frozen: i.frozen, dbConnections: i.db.open.size, valkeyConnections: i.valkey.open.size,
      idleSeconds: Math.round((Date.now() - i.lastUsed) / 1000),
    }));
    sendJson(res, 200, {
      settings, ...stats,
      bootMsAvg: stats.coldStarts ? Math.round(stats.bootMsTotal / stats.coldStarts) : 0,
      dbConnectionsOpen: openDbConnections(), zombieDbConnectionsOpen: zombies.size, queued: queue.length, instances: list,
    });
    return;
  }
  void invoke(req, res).catch((error) => {
    process.stderr.write(`[emu] ${String(error)}\n`);
    sendJson(res, 502, { error: { code: "EMULATOR_ERROR" } });
  });
});
server.keepAliveTimeout = 5_000;

setInterval(() => {
  for (const instance of instances.values()) {
    if (instance.frozen && instance.active === 0 && Date.now() - instance.lastUsed > settings.idleEvictMs) evict(instance, "idle");
  }
}, 2_000).unref();

async function prewarm(count: number): Promise<void> {
  const booted = await Promise.all(Array.from({ length: Math.min(count, settings.maxInstances) }, () => spawnInstance()));
  await Promise.all(booted.map((instance) => instance.ready));
  // api/index.ts imports the app lazily on the first invocation (as on Vercel); one liveness
  // request per instance pays that cost now instead of inside the measured scenario.
  await Promise.all(booted.map((instance) => new Promise<void>((done) => {
    const warm = httpRequest({ host: "127.0.0.1", port: instance.port, path: "/api/health", headers: { "x-emu-invocation": `prewarm-${instance.id}` } },
      (response) => { response.resume(); response.on("end", () => done()); });
    warm.on("error", () => done());
    warm.end();
  })));
  for (const instance of booted) {
    instance.frozen = true;
    instance.child.kill("SIGSTOP");
  }
}

void prewarm(settings.prewarm).then(() => server.listen(settings.port, "127.0.0.1", () => {
  process.stdout.write(`[emu] Vercel emulator on http://127.0.0.1:${settings.port} ` +
    `(concurrency ${settings.concurrency}, max ${settings.maxInstances} instances, ${settings.maxDurationMs / 1000}s limit, ` +
    `DB rtt ${settings.dbRttMs} ms, pool ${settings.dbPoolMax}, prewarmed ${instances.size})\n`);
}));

function shutdown(): void {
  process.stdout.write(`[emu] summary ${JSON.stringify(stats)}\n`);
  for (const instance of instances.values()) { instance.child.kill("SIGCONT"); instance.child.kill("SIGKILL"); }
  for (const socket of zombies) socket.destroy();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
