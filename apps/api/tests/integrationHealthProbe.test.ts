import { test } from "node:test";
import assert from "node:assert/strict";
import { HttpIntegrationHealthProbe } from "../src/Infrastructure/health/HttpIntegrationHealthProbe";

test("readiness probe reports operational when the dependency is ready", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ status: "ready" }), { status: 200 });

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "https://mail.example.test",
      objectStore: null,
      pdfUrl: "",
      excelUrl: "",
    });
    assert.deepEqual(await probe.check("email"), {
      status: "operational",
      checkMode: "readiness",
      detailCode: "smtp_reachable",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("missing readiness endpoint falls back to degraded liveness", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    return url.endsWith("/api/ready")
      ? new Response(null, { status: 404 })
      : new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  };

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "https://mail.example.test",
      objectStore: null,
      pdfUrl: "",
      excelUrl: "",
    });
    assert.deepEqual(await probe.check("email"), {
      status: "degraded",
      checkMode: "liveness",
      detailCode: "readiness_unavailable",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("file storage is judged by whether the bucket answers", async () => {
  const probe = (objectStore: { ping(): Promise<void> } | null) =>
    new HttpIntegrationHealthProbe({ emailUrl: "", objectStore, pdfUrl: "", excelUrl: "" }).check("storage");

  assert.deepEqual(await probe({ ping: async () => {} }), { status: "operational", checkMode: "readiness", detailCode: "provider_reachable" });
  assert.deepEqual(await probe({ ping: async () => { throw new Error("no bucket"); } }), { status: "unavailable", checkMode: "readiness", detailCode: "provider_unreachable" });
  assert.deepEqual(await probe(null), { status: "unavailable", checkMode: "readiness", detailCode: "not_configured" });
});

test("malformed successful readiness response is degraded rather than falsely operational", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 });

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "https://mail.example.test",
      objectStore: null,
      pdfUrl: "",
      excelUrl: "",
    });
    assert.deepEqual(await probe.check("email"), {
      status: "degraded",
      checkMode: "readiness",
      detailCode: "readiness_failed",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("unreachable liveness probe is unavailable without exposing an exception", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("private host detail"); };

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "",
      objectStore: null,
      pdfUrl: "https://pdf.example.test",
      excelUrl: "",
    });
    assert.deepEqual(await probe.check("pdf"), {
      status: "unavailable",
      checkMode: "liveness",
      detailCode: "service_unreachable",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
