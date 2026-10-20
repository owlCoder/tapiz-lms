// Burst load test: N parallel password logins overlapping with a proportional number of
// parallel QR scans, against the disposable local burst-mode stack (see
// docker-compose.loadtest.yml). Run via the official grafana/k6 Docker image — no local k6
// install required. See loadtest/README.md for the full run procedure and how to interpret
// results.
//
// This script measures the REAL plateau — it does not assume bcryptjs blocks the event loop,
// it records what actually happens under the two overlapping bursts and reports it in the k6
// summary (p50/p95/p99, success/fail counts, HTTP status breakdown).
//
// Burst size: single run via LOADTEST_STUDENT_COUNT/LOADTEST_QR_SCAN_COUNT (unchanged,
// defaults 500/50), OR set K6_BURST_SIZES (comma-separated login counts, e.g. "50,100,200,500")
// to run multiple sizes sequentially in one k6 invocation, sharing these same scenario
// functions — the QR scan count for each size scales proportionally (1 scan per 10 logins,
// same 500:50 ratio as the original single-size default), so results are directly comparable
// across sizes and attributable per size in the summary output (see the `burst_size` tag on
// every request/metric).
import http from "k6/http";
import { check } from "k6";
import { Counter, Trend } from "k6/metrics";

const BASE_URL = __ENV.LOADTEST_API_BASE_URL || "http://localhost:58081";
const DEMO_PASSWORD = __ENV.LOADTEST_DEMO_PASSWORD || "DemoLozinka123!";
const DEMO_DOMAIN = "demo.tapiz.local";
// Matches the fixed live-session QR token of the first demo subject in the local seed data.
const QR_TOKEN = __ENV.LOADTEST_QR_TOKEN || "demo-p1-live";
const SESSION_ID = parseInt(__ENV.LOADTEST_SESSION_ID || "0", 10);

// Same 500-login:50-scan ratio as the original single-size default (10:1).
const SCAN_RATIO = 10;

const burstSizesEnv = __ENV.K6_BURST_SIZES;
const BURST_SIZES = burstSizesEnv
  ? burstSizesEnv.split(",").map((s) => parseInt(s.trim(), 10)).filter((n) => n > 0)
  : [parseInt(__ENV.LOADTEST_STUDENT_COUNT || "500", 10)];

const loginSuccess = new Counter("login_success");
const loginFailure = new Counter("login_failure");
const scanSuccess = new Counter("scan_success");
const scanFailure = new Counter("scan_failure");
const loginDuration = new Trend("login_duration_ms", true);
const scanDuration = new Trend("scan_duration_ms", true);

const scenarios = {};
let startOffsetSeconds = 0;
for (const size of BURST_SIZES) {
  const scanCount = __ENV.LOADTEST_QR_SCAN_COUNT
    ? parseInt(__ENV.LOADTEST_QR_SCAN_COUNT, 10)
    : Math.max(1, Math.round(size / SCAN_RATIO));

  // Sequential per size (not overlapping across sizes) so each size's plateau is attributable
  // on its own — overlapping login+scan WITHIN one size is still simultaneous (startTime is
  // identical for the pair), matching the original single-size design.
  scenarios[`login_burst_${size}`] = {
    executor: "shared-iterations",
    exec: "loginScenario",
    vus: Math.min(size, size),
    iterations: size,
    maxDuration: "120s",
    startTime: `${startOffsetSeconds}s`,
    env: { BURST_SIZE: String(size) },
    tags: { burst_size: String(size) },
  };
  scenarios[`qr_scan_burst_${size}`] = {
    executor: "shared-iterations",
    exec: "scanScenario",
    vus: Math.min(scanCount, scanCount),
    iterations: scanCount,
    maxDuration: "120s",
    startTime: `${startOffsetSeconds}s`,
    env: { BURST_SIZE: String(size) },
    tags: { burst_size: String(size) },
  };
  // 150s gap: 120s maxDuration per scenario pair + 30s cool-down so one size's tail requests
  // never overlap the next size's burst — keeps per-size p95/p99 attribution honest.
  startOffsetSeconds += 150;
}

export const options = {
  scenarios,
  thresholds: {
    // Informational, not a pass/fail gate baked into a false "it worked" claim — the actual
    // README.md report states the measured numbers regardless of whether these are met.
    http_req_duration: ["p(95)<5000"],
  },
};

export function loginScenario() {
  // BURST_SIZE is set per-scenario (see the `env:` block built above) so the email index wraps
  // against THIS size's own student count, not a fixed global constant — required now that
  // multiple sizes can run in the same k6 invocation via K6_BURST_SIZES.
  const studentCount = parseInt(__ENV.BURST_SIZE, 10);
  const i = (__VU - 1) % studentCount + 1;
  const email = `student${String(i).padStart(2, "0")}@${DEMO_DOMAIN}`;
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password: DEMO_PASSWORD }),
    { headers: { "Content-Type": "application/json" }, tags: { name: "login", burst_size: __ENV.BURST_SIZE } },
  );
  loginDuration.add(res.timings.duration, { burst_size: __ENV.BURST_SIZE });
  const ok = check(res, { "login: 200": (r) => r.status === 200 });
  if (ok) loginSuccess.add(1, { burst_size: __ENV.BURST_SIZE });
  else loginFailure.add(1, { burst_size: __ENV.BURST_SIZE });
}

export function scanScenario() {
  // Every scan authenticates as student01 first — the scan endpoint requires a student bearer
  // token, and re-using one seeded account for all scan VUs keeps this script independent of
  // exactly how many students were seeded.
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: `student01@${DEMO_DOMAIN}`, password: DEMO_PASSWORD }),
    { headers: { "Content-Type": "application/json" }, tags: { name: "scan_login", burst_size: __ENV.BURST_SIZE } },
  );
  if (loginRes.status !== 200) {
    scanFailure.add(1, { burst_size: __ENV.BURST_SIZE });
    return;
  }
  const token = loginRes.json("token");
  const res = http.post(
    `${BASE_URL}/api/attendance/scan`,
    JSON.stringify({ sessionId: SESSION_ID, token: QR_TOKEN }),
    {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      tags: { name: "scan", burst_size: __ENV.BURST_SIZE },
    },
  );
  scanDuration.add(res.timings.duration, { burst_size: __ENV.BURST_SIZE });
  // A duplicate-scan 4xx from the same re-used account is an expected/acceptable outcome for
  // every VU after the first — only a 5xx or timeout counts as a real scan failure here.
  const ok = check(res, { "scan: not 5xx": (r) => r.status < 500 });
  if (ok) scanSuccess.add(1, { burst_size: __ENV.BURST_SIZE });
  else scanFailure.add(1, { burst_size: __ENV.BURST_SIZE });
}
