// Burst load test: ~500 parallel password logins overlapping with ~50 parallel QR scans,
// against the disposable local burst-mode stack (see docker-compose.loadtest.yml). Run via the
// official grafana/k6 Docker image — no local k6 install required. See loadtest/README.md for
// the full run procedure and how to interpret results.
//
// This script measures the REAL plateau — it does not assume bcryptjs blocks the event loop,
// it records what actually happens under the two overlapping bursts and reports it in the k6
// summary (p50/p95/p99, success/fail counts, HTTP status breakdown).
import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const BASE_URL = __ENV.LOADTEST_API_BASE_URL || "http://localhost:58081";
const STUDENT_COUNT = parseInt(__ENV.LOADTEST_STUDENT_COUNT || "500", 10);
const QR_SCAN_COUNT = parseInt(__ENV.LOADTEST_QR_SCAN_COUNT || "50", 10);
const DEMO_PASSWORD = __ENV.LOADTEST_DEMO_PASSWORD || "DemoLozinka123!";
const DEMO_DOMAIN = "demo.tapiz.local";
// Matches seed-demo.ts's fixed live-session QR token for the first demo subject.
const QR_TOKEN = __ENV.LOADTEST_QR_TOKEN || "demo-p1-live";
const SESSION_ID = parseInt(__ENV.LOADTEST_SESSION_ID || "0", 10);

const loginSuccess = new Counter("login_success");
const loginFailure = new Counter("login_failure");
const scanSuccess = new Counter("scan_success");
const scanFailure = new Counter("scan_failure");
const loginDuration = new Trend("login_duration_ms", true);
const scanDuration = new Trend("scan_duration_ms", true);

export const options = {
  scenarios: {
    // 500 password logins fired as close to simultaneously as k6's `shared-iterations`
    // executor allows, one VU per login — this is the CPU-bound bcryptjs burst.
    login_burst: {
      executor: "shared-iterations",
      exec: "loginScenario",
      vus: Math.min(STUDENT_COUNT, 500),
      iterations: STUDENT_COUNT,
      maxDuration: "120s",
      startTime: "0s",
    },
    // 50 QR scans, started at the same time as the login burst so the overlap is real, not
    // sequential — this is what actually tests whether bcrypt CPU saturation degrades an
    // unrelated Valkey-backed hot path on the same replica.
    qr_scan_burst: {
      executor: "shared-iterations",
      exec: "scanScenario",
      vus: Math.min(QR_SCAN_COUNT, 50),
      iterations: QR_SCAN_COUNT,
      maxDuration: "120s",
      startTime: "0s",
    },
  },
  thresholds: {
    // Informational, not a pass/fail gate baked into a false "it worked" claim — the actual
    // README.md report states the measured numbers regardless of whether these are met.
    http_req_duration: ["p(95)<5000"],
  },
};

export function loginScenario() {
  const i = (__VU - 1) % STUDENT_COUNT + 1;
  const email = `student${String(i).padStart(2, "0")}@${DEMO_DOMAIN}`;
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password: DEMO_PASSWORD }),
    { headers: { "Content-Type": "application/json" }, tags: { name: "login" } },
  );
  loginDuration.add(res.timings.duration);
  const ok = check(res, { "login: 200": (r) => r.status === 200 });
  if (ok) loginSuccess.add(1); else loginFailure.add(1);
}

export function scanScenario() {
  // Every scan authenticates as student01 first — the scan endpoint requires a student bearer
  // token, and re-using one seeded account for all scan VUs keeps this script independent of
  // exactly how many students were seeded.
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: `student01@${DEMO_DOMAIN}`, password: DEMO_PASSWORD }),
    { headers: { "Content-Type": "application/json" }, tags: { name: "scan_login" } },
  );
  if (loginRes.status !== 200) {
    scanFailure.add(1);
    return;
  }
  const token = loginRes.json("token");
  const res = http.post(
    `${BASE_URL}/api/attendance/scan`,
    JSON.stringify({ sessionId: SESSION_ID, token: QR_TOKEN }),
    {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      tags: { name: "scan" },
    },
  );
  scanDuration.add(res.timings.duration);
  // A duplicate-scan 4xx from the same re-used account is an expected/acceptable outcome for
  // every VU after the first — only a 5xx or timeout counts as a real scan failure here.
  const ok = check(res, { "scan: not 5xx": (r) => r.status < 500 });
  if (ok) scanSuccess.add(1); else scanFailure.add(1);
}
