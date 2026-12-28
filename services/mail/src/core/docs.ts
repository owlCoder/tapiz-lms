/**
 * Minimal status / landing page served at `/` and `/api/docs`.
 *
 * Intentionally lightweight — just enough so the service root is a branded
 * status page instead of a bare 404. Full API documentation lives in
 * `tapiz-docs`; this page only confirms the service is up and links there.
 */

const SERVICE_NAME = "Tapiz Mail";
const SERVICE_TAG = "MAIL SERVICE";
const VERSION = process.env.npm_package_version ?? "2.0.0";
const DOCS_URL = "https://owlcoder.github.io/tapiz-docs/";

const THEME = /* css */ `
:root {
  color-scheme: dark;
  --ink-100:#06080c; --ink-200:#0c0f16; --border-hi:#2a3346;
  --txt-1:#f1f4f9; --txt-2:#aab3c2; --txt-3:#7f8a9b;
  --accent:#5ee7ff; --accent-soft:color-mix(in srgb,#5ee7ff 12%,transparent);
  --signal:#d4ff3a; --good:#4dd6a3; --warn:#ff7a4d;
  --font-body:"IBM Plex Sans",system-ui,sans-serif;
  --font-mono:"IBM Plex Mono",ui-monospace,monospace;
}
* { box-sizing:border-box; margin:0; padding:0; }
html,body {
  min-height:100%;
  background:
    radial-gradient(circle at 20% 18%, color-mix(in srgb,var(--accent) 14%,transparent), transparent 26rem),
    radial-gradient(circle at 82% 0%, color-mix(in srgb,var(--signal) 9%,transparent), transparent 22rem),
    var(--ink-100);
  color:var(--txt-1); font-family:var(--font-body); line-height:1.6;
}
.wrap { min-height:100vh; display:grid; place-items:center; padding:24px; }
.card {
  width:100%; max-width:480px; border:1px solid var(--border-hi);
  background:var(--ink-200); border-radius:20px; padding:32px;
  box-shadow:0 18px 40px rgba(0,0,0,.28);
}
.brand { display:flex; align-items:center; gap:12px; }
.mark {
  display:inline-grid; place-items:center; width:40px; height:40px; border-radius:12px;
  border:1px solid var(--border-hi); background:var(--accent-soft); color:var(--accent);
  font-family:var(--font-mono); font-weight:700; font-size:16px;
}
.name { font-size:18px; font-weight:700; letter-spacing:-.02em; }
.tag {
  font-family:var(--font-mono); font-size:10px; letter-spacing:.16em;
  color:var(--txt-3); text-transform:uppercase;
}
.status {
  margin-top:24px; display:flex; align-items:center; gap:10px;
  border:1px solid var(--border-hi); border-radius:12px; padding:12px 14px;
}
.dot { width:9px; height:9px; border-radius:999px; background:var(--txt-3); }
.dot.ok { background:var(--good); box-shadow:0 0 0 4px color-mix(in srgb,var(--good) 20%,transparent); }
.dot.down { background:var(--warn); }
.status-text { font-family:var(--font-mono); font-size:13px; color:var(--txt-2); }
.meta { margin-top:18px; display:flex; gap:8px; flex-wrap:wrap; }
.chip {
  font-family:var(--font-mono); font-size:11px; color:var(--txt-3);
  border:1px solid var(--border-hi); border-radius:999px; padding:4px 10px;
}
.docs {
  margin-top:24px; display:inline-flex; align-items:center; gap:8px;
  text-decoration:none; color:var(--ink-100); background:var(--accent);
  font-family:var(--font-mono); font-size:13px; font-weight:600;
  border-radius:28px; padding:10px 18px; border:none; transition:box-shadow .16s;
}
.docs:hover { box-shadow:4px 4px 0 0 var(--signal); }
@media (prefers-reduced-motion:reduce) { .docs { transition:none; } }
`;

export const docsHtml = /* html */ `<!DOCTYPE html>
<html lang="sr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${SERVICE_NAME} — Status</title>
<style>${THEME}</style>
</head>
<body>
<div class="wrap">
  <main class="card">
    <div class="brand">
      <span class="mark">T</span>
      <div>
        <div class="name">${SERVICE_NAME}</div>
        <div class="tag">${SERVICE_TAG}</div>
      </div>
    </div>

    <div class="status">
      <span class="dot" id="dot"></span>
      <span class="status-text" id="status">checking…</span>
    </div>

    <div class="meta">
      <span class="chip">v${VERSION}</span>
      <span class="chip">GET /api/health</span>
      <span class="chip" title="Optional &quot;locale&quot; on any request body; defaults to sr">sr · sr-Cyrl · en · hu · fr</span>
    </div>

    <a class="docs" href="${DOCS_URL}">API documentation →</a>
  </main>
</div>
<script>
  fetch("/api/health")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(() => {
      document.getElementById("dot").className = "dot ok";
      document.getElementById("status").textContent = "operational";
    })
    .catch(() => {
      document.getElementById("dot").className = "dot down";
      document.getElementById("status").textContent = "unavailable";
    });
</script>
</body>
</html>`;
