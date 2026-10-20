// QR scan burst: N distinct, already signed-in students scan the same live session at the same
// moment — the lecture-hall scenario. Unlike k6-burst.js, sign-in happens in setup() and is not
// measured, so the numbers describe the scan path alone (auth middleware + Valkey Lua script).
//
// Target-agnostic: works against the local burst stack or a deployed preview, e.g.
//   docker run --rm -i -v "$PWD:/s" grafana/k6 run /s/k6-scan-burst.js \
//     -e LOADTEST_API_BASE_URL=https://tapiz-rest-api-git-dev-<team>.vercel.app \
//     -e LOADTEST_SCAN_COUNT=100
//
// Data: the local seed data from `npx tsx apps/api/scripts/modernization/seedLocalApp.ts --reset` (SEED_STUDENT_COUNT >= LOADTEST_SCAN_COUNT).
// NEVER point this at production: it signs in demo accounts and records real attendance rows.
// A student can be recorded once per session, so a repeat run reports "duplicate" (409) for
// already-recorded students — still the full hot path, but no new writes.
import http from "k6/http";
import { check } from "k6";
import { Counter, Trend } from "k6/metrics";

const BASE_URL = __ENV.LOADTEST_API_BASE_URL || "http://localhost:58081";
const PASSWORD = __ENV.LOADTEST_DEMO_PASSWORD || "DemoLozinka123!";
const DOMAIN = "demo.tapiz.local";
const SUBJECT_CODE = __ENV.LOADTEST_SUBJECT_CODE || "DEMO-P1";
// The seeded live session of the first demo subject uses this fixed token.
const QR_TOKEN = __ENV.LOADTEST_QR_TOKEN || "demo-p1-live";
const SCAN_COUNT = parseInt(__ENV.LOADTEST_SCAN_COUNT || "50", 10);
const LOGIN_BATCH = 10;

const scanOk = new Counter("scan_recorded");
const scanDuplicate = new Counter("scan_duplicate");
const scanRejected = new Counter("scan_rejected_4xx");
const scanFailed = new Counter("scan_failed_5xx_or_timeout");
const scanDuration = new Trend("scan_duration_ms", true);

export const options = {
  setupTimeout: "300s",
  scenarios: {
    scan_burst: {
      executor: "per-vu-iterations",
      vus: SCAN_COUNT,
      iterations: 1,
      maxDuration: "60s",
    },
  },
  // Only 200 (recorded) and 409 (duplicate on a repeat run) are valid outcomes. A 401/403/404 means
  // the scan was refused (expired QR, revoked session, not enrolled), so it fails the run like a 5xx
  // would, instead of hiding in a counter nobody asserts on.
  thresholds: {
    scan_failed_5xx_or_timeout: ["count==0"],
    scan_rejected_4xx: ["count==0"],
    "checks{check:scan accepted (200/409)}": ["rate==1"],
    scan_duration_ms: ["p(95)<3000"],
  },
};

function email(i) {
  return `student${String(i).padStart(2, "0")}@${DOMAIN}`;
}

export function setup() {
  const tokens = [];
  for (let start = 1; start <= SCAN_COUNT; start += LOGIN_BATCH) {
    const batch = [];
    for (let i = start; i < start + LOGIN_BATCH && i <= SCAN_COUNT; i++) {
      batch.push(["POST", `${BASE_URL}/api/auth/login`, JSON.stringify({ email: email(i), password: PASSWORD }),
        { headers: { "Content-Type": "application/json" }, tags: { name: "setup_login" } }]);
    }
    for (const res of http.batch(batch)) {
      if (res.status !== 200) throw new Error(`setup login failed: HTTP ${res.status} ${res.body}`);
      tokens.push(res.json("token"));
    }
  }

  const auth = { headers: { Authorization: `Bearer ${tokens[0]}` }, tags: { name: "setup_lookup" } };
  const subjects = http.get(`${BASE_URL}/api/subjects/enrolled`, auth).json();
  const subject = subjects.find((s) => s.code === SUBJECT_CODE);
  if (!subject) throw new Error(`student01 is not enrolled in ${SUBJECT_CODE}`);
  const sessions = http.get(`${BASE_URL}/api/sessions/student?subjectId=${subject.id}`, auth).json();
  const live = sessions.find((s) => s.isActive);
  if (!live) throw new Error(`no active session for ${SUBJECT_CODE} — re-seed local data (apps/api/scripts/modernization/seedLocalApp.ts --reset)`);

  return { tokens, sessionId: live.id };
}

export default function (data) {
  const token = data.tokens[__VU - 1];
  const res = http.post(
    `${BASE_URL}/api/attendance/scan`,
    JSON.stringify({ sessionId: data.sessionId, token: QR_TOKEN }),
    { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, tags: { name: "scan" }, timeout: "30s" },
  );
  scanDuration.add(res.timings.duration);
  check(res, { "scan accepted (200/409)": (r) => r.status === 200 || r.status === 409 });

  if (res.status >= 200 && res.status < 300) scanOk.add(1);
  else if (res.status === 409) scanDuplicate.add(1);
  else if (res.status > 0 && res.status < 500) {
    scanRejected.add(1);
    console.warn(`scan rejected: VU ${__VU} HTTP ${res.status} ${String(res.body).slice(0, 160)}`);
  } else {
    scanFailed.add(1);
    console.warn(`scan failed: VU ${__VU} HTTP ${res.status} ${res.error || ""} ${String(res.body).slice(0, 160)}`);
  }
}
