import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret";

test("studentQrToken: issue → verify round-trips the identity claims", async () => {
  const { issueStudentQrToken, verifyStudentQrToken, STUDENT_QR_TOKEN_TTL_S } = await import(
    "../src/Application/services/attendance/studentQrToken"
  );

  const issued = issueStudentQrToken({ studentId: 9, firstName: "Ana", lastName: "Anić" });
  assert.equal(issued.expiresIn, STUDENT_QR_TOKEN_TTL_S);

  const verified = verifyStudentQrToken(issued.token);
  assert.ok(verified.ok);
  assert.deepEqual(verified.claims, { studentId: 9, firstName: "Ana", lastName: "Anić" });
});

test("studentQrToken: a regular access token (no purpose claim) is rejected as invalid", async () => {
  const { verifyStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");

  const accessToken = jwt.sign(
    { sub: 9, email: "student@example.com", role: "student", plan: "starter", firstName: "Ana", lastName: "Anić" },
    process.env.JWT_SECRET as string,
    { expiresIn: "1h" },
  );

  const verified = verifyStudentQrToken(accessToken);
  assert.deepEqual(verified, { ok: false, reason: "invalid" });
});

test("studentQrToken: a QR token is not accepted by the auth middleware payload shape (no role)", async () => {
  const { issueStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");

  const issued = issueStudentQrToken({ studentId: 9, firstName: "Ana", lastName: "Anić" });
  const decoded = jwt.verify(issued.token, process.env.JWT_SECRET as string) as Record<string, unknown>;
  assert.equal(decoded.role, undefined, "QR token must not carry a role claim usable as a session token");
});

test("studentQrToken: an expired token is rejected as expired", async () => {
  const { verifyStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");

  const expired = jwt.sign(
    { sub: 9, purpose: "student-qr", firstName: "Ana", lastName: "Anić" },
    process.env.JWT_SECRET as string,
    { expiresIn: -10 },
  );

  const verified = verifyStudentQrToken(expired);
  assert.deepEqual(verified, { ok: false, reason: "expired" });
});

test("studentQrToken: a token signed with a different secret is rejected as invalid", async () => {
  const { verifyStudentQrToken } = await import("../src/Application/services/attendance/studentQrToken");

  const forged = jwt.sign(
    { sub: 9, purpose: "student-qr", firstName: "Ana", lastName: "Anić" },
    "wrong-secret",
    { expiresIn: 120 },
  );

  const verified = verifyStudentQrToken(forged);
  assert.deepEqual(verified, { ok: false, reason: "invalid" });
});
