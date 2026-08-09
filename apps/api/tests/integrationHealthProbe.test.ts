import { test } from "node:test";
import assert from "node:assert/strict";
import { HttpIntegrationHealthProbe } from "../src/Infrastructure/health/HttpIntegrationHealthProbe";

test("readiness probe reports operational when the dependency is ready", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ status: "ready" }), { status: 200 });

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "https://mail.example.test",
      storageUrl: "",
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
      storageUrl: "",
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

test("not-ready dependency reports its failed readiness check rather than a host outage", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(
    JSON.stringify({ status: "not_ready", checks: { provider: false } }),
    { status: 503 },
  );

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "",
      storageUrl: "https://storage.example.test",
      pdfUrl: "",
      excelUrl: "",
    });
    assert.deepEqual(await probe.check("storage"), {
      status: "unavailable",
      checkMode: "readiness",
      detailCode: "provider_unreachable",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("malformed successful readiness response is degraded rather than falsely operational", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 });

  try {
    const probe = new HttpIntegrationHealthProbe({
      emailUrl: "https://mail.example.test",
      storageUrl: "",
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
      storageUrl: "",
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
