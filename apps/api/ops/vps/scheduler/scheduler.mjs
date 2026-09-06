#!/usr/bin/env node
// Private VPS scheduler: replays the cron cadences currently owned by .github/workflows/*.yml
// over the Docker network instead of the public internet. Does not replace those GitHub
// workflows — see ../README.md's "Scheduler" section for the exact condition under which they
// may be turned off.
//
// Not pg_cron: these jobs run application rules and call external services (mail, storage),
// not pure SQL, so they belong behind the API's own authenticated routes.
import { readFileSync, existsSync, mkdirSync, writeFileSync, readFileSync as readFileSyncState } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://caddy:8080";
const CRON_SECRET = process.env.CRON_SECRET;
const STATE_DIR = process.env.SCHEDULER_STATE_DIR ?? "/var/lib/tapiz-scheduler";
const STATE_FILE = `${STATE_DIR}/last-run.json`;
const CHECK_INTERVAL_MS = 60_000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 5_000;

if (!CRON_SECRET) {
  console.error(JSON.stringify({ level: "error", msg: "CRON_SECRET is not set; scheduler cannot authenticate cron routes" }));
  process.exit(1);
}

const jobsPath = new URL("./jobs.json", import.meta.url);
const jobs = JSON.parse(readFileSync(jobsPath, "utf8"));

if (!existsSync(STATE_DIR)) mkdirSync(STATE_DIR, { recursive: true });

function loadState() {
  if (!existsSync(STATE_FILE)) return {};
  try {
    return JSON.parse(readFileSyncState(STATE_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveState(state) {
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

let state = loadState();

function log(level, msg, extra = {}) {
  console.log(JSON.stringify({ level, msg, time: new Date().toISOString(), ...extra }));
}

/** Minimal 5-field cron matcher (minute hour day month weekday). Supports `*`, `N`, `N-M`, `*\/N`, and comma lists. */
function fieldMatches(field, value) {
  return field.split(",").some((part) => {
    if (part === "*") return true;
    const stepMatch = part.match(/^\*\/(\d+)$/);
    if (stepMatch) return value % Number(stepMatch[1]) === 0;
    const rangeMatch = part.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) return value >= Number(rangeMatch[1]) && value <= Number(rangeMatch[2]);
    return Number(part) === value;
  });
}

function cronMatchesNow(expr, date) {
  const [minute, hour, day, month, weekday] = expr.split(" ");
  return (
    fieldMatches(minute, date.getUTCMinutes()) &&
    fieldMatches(hour, date.getUTCHours()) &&
    fieldMatches(day, date.getUTCDate()) &&
    fieldMatches(month, date.getUTCMonth() + 1) &&
    fieldMatches(weekday, date.getUTCDay())
  );
}

/** A job may list several cron expressions (OR'd together), mirroring the original workflow files. */
function jobDueNow(job, date) {
  return job.cron.some((expr) => cronMatchesNow(expr, date));
}

async function callRoute(job) {
  const url = `${API_BASE_URL}${job.path}`;
  const res = await fetch(url, {
    method: job.method,
    headers: { Authorization: `Bearer ${CRON_SECRET}` },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
  return text;
}

/** Retention drains in batches; loop while the response reports `"done":false`, same as retention-cron.yml. */
async function runDrainLoop(job) {
  for (let pass = 1; pass <= 5; pass++) {
    const body = await callRoute(job);
    log("info", `${job.name}: pass ${pass}`, { body: body.slice(0, 300) });
    if (/"done":true/.test(body)) return;
    await sleep(10_000);
  }
  throw new Error("retention did not drain in 5 passes");
}

async function runJob(job) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (job.drainLoop) {
        await runDrainLoop(job);
      } else {
        await callRoute(job);
      }
      state[job.name] = { lastRunAt: new Date().toISOString(), outcome: "success" };
      saveState(state);
      log("info", `${job.name}: succeeded`, { attempt });
      return;
    } catch (err) {
      log("warn", `${job.name}: attempt ${attempt} failed`, { error: String(err) });
      if (attempt === MAX_RETRIES) {
        state[job.name] = { lastRunAt: new Date().toISOString(), outcome: "failed", error: String(err) };
        saveState(state);
        log("error", `${job.name}: all ${MAX_RETRIES} attempts failed`, { error: String(err) });
        return;
      }
      await sleep(RETRY_DELAY_MS);
    }
  }
}

// One in-flight run per job at a time — the outer minute tick only starts a job if its
// previous invocation (if any) has already resolved, so overlapping schedules never stack.
const running = new Set();

async function tick() {
  const now = new Date();
  for (const job of jobs) {
    if (running.has(job.name)) continue;
    if (!jobDueNow(job, now)) continue;
    running.add(job.name);
    runJob(job)
      .finally(() => running.delete(job.name));
  }
}

log("info", "scheduler started", { jobs: jobs.map((j) => j.name), apiBaseUrl: API_BASE_URL });

// Align to the next minute boundary so cron matching (minute-resolution) behaves predictably,
// then check every minute thereafter.
const msIntoMinute = Date.now() % 60_000;
await sleep(60_000 - msIntoMinute);
void tick();
setInterval(() => { void tick(); }, CHECK_INTERVAL_MS);
