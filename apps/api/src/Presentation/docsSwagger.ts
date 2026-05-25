type SwaggerAssets = {
  css: string[];
  js: string[];
};

function tagsSorter(): string {
  return "(a, b) => a.localeCompare(b)";
}

function operationsSorter(): string {
  return "(a, b) => a.get('path').localeCompare(b.get('path'))";
}

export function buildSwaggerDocsHtml(asset: SwaggerAssets, apiVersion: string): string {
  const cssLinks = asset.css.map((url) => `<link rel=\"stylesheet\" href=\"${url}\" />`).join("\n");
  const jsScripts = asset.js.map((url) => `<script src=\"${url}\" crossorigin=\"anonymous\"></script>`).join("\n");

  return `
<div class="tapiz-docs-shell">
  <header class="tapiz-topbar">
    <div class="tapiz-brand">
      <strong>Tapiz (REST API)</strong>
      <span class="tapiz-version">v${apiVersion}</span>
      <span id="tapiz-status" class="tapiz-status">CHECKING</span>
    </div>
    <nav class="tapiz-links">
      <a href="/api/openapi.json" target="_blank" rel="noreferrer">OpenAPI JSON</a>
    </nav>
  </header>

  <section class="tapiz-health" id="tapiz-health">
    <div class="health-banner">
      <span id="health-dot" class="health-dot"></span>
      <span id="health-title" class="health-title">Loading health...</span>
      <span id="health-time" class="health-time">-</span>
    </div>
    <div class="health-grid">
      <article class="health-card"><span class="k">Service</span><strong id="h-service">-</strong></article>
      <article class="health-card"><span class="k">Environment</span><strong id="h-env">-</strong></article>
      <article class="health-card"><span class="k">DB</span><strong id="h-db">-</strong></article>
      <article class="health-card"><span class="k">DB Latency</span><strong id="h-latency">-</strong></article>
      <article class="health-card"><span class="k">Uptime</span><strong id="h-uptime">-</strong></article>
      <article class="health-card"><span class="k">Heap Used</span><strong id="h-heap">-</strong></article>
    </div>
  </section>

  <div id="swagger-ui"></div>
</div>

${cssLinks}
${jsScripts}

<style>
:root {
  --tapiz-ink-100: #06080c;
  --tapiz-ink-200: #0c0f16;
  --tapiz-ink-300: #11151e;
  --tapiz-ink-400: #1d222d;
  --tapiz-border: #1d2330;
  --tapiz-border-hi: #2a3346;
  --tapiz-txt-1: #f1f4f9;
  --tapiz-txt-2: #c3cedf;
  --tapiz-txt-3: #8b97ac;
  --tapiz-primary-300: #5ee7ff;
  --tapiz-primary-500: #1eb5d4;
  --tapiz-primary-700: #0e7088;
  --tapiz-signal-400: #d4ff3a;
  --tapiz-warn: #ff7a4d;
}

html, body {
  margin: 0;
  background: var(--tapiz-ink-200);
  color: var(--tapiz-txt-1);
  font-family: "IBM Plex Sans", "Segoe UI", sans-serif;
}

.tapiz-topbar {
  position: sticky;
  top: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--tapiz-border-hi);
  background: linear-gradient(90deg, var(--tapiz-ink-100), var(--tapiz-ink-300));
}

.tapiz-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.tapiz-brand strong {
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  color: var(--tapiz-primary-300);
  letter-spacing: .04em;
}

.tapiz-version {
  color: var(--tapiz-txt-3);
  font-family: "IBM Plex Mono", ui-monospace, monospace;
}

.tapiz-status {
  color: var(--tapiz-txt-2);
  border: 1px solid var(--tapiz-border-hi);
  padding: 2px 8px;
  font-size: 11px;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  letter-spacing: .08em;
}

.tapiz-status.ok { color: var(--tapiz-signal-400); border-color: #5a700f; }
.tapiz-status.fail { color: var(--tapiz-warn); border-color: #7a3a25; }

.tapiz-links {
  display: flex;
  gap: 10px;
}

.tapiz-links a {
  color: var(--tapiz-primary-300);
  text-decoration: none;
  font-size: 12px;
  border: 1px solid var(--tapiz-border);
  padding: 4px 8px;
}

.tapiz-links a:hover {
  border-color: var(--tapiz-primary-700);
  color: #fff;
}

.tapiz-health {
  max-width: 1320px;
  margin: 12px auto 8px;
  padding: 0 12px;
}

.health-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--tapiz-border-hi);
  background: var(--tapiz-ink-300);
}

.health-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--tapiz-txt-3);
}

.health-dot.ok { background: var(--tapiz-signal-400); }
.health-dot.fail { background: var(--tapiz-warn); }

.health-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--tapiz-txt-1);
}

.health-time {
  margin-left: auto;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
  font-size: 11px;
  color: var(--tapiz-txt-3);
}

.health-grid {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
}

.health-card {
  border: 1px solid var(--tapiz-border);
  background: var(--tapiz-ink-300);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.health-card .k {
  color: var(--tapiz-txt-3);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: .08em;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
}

.health-card strong {
  color: var(--tapiz-txt-1);
  font-size: 13px;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
}

@media (max-width: 980px) {
  .health-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@media (max-width: 640px) {
  .health-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.swagger-ui {
  background: var(--tapiz-ink-200);
  color: var(--tapiz-txt-2);
}

.swagger-ui .topbar,
.swagger-ui .scheme-container,
.swagger-ui .information-container {
  display: none;
}

.swagger-ui .wrapper {
  max-width: 1320px;
}

.swagger-ui .opblock {
  border-radius: 0 !important;
  box-shadow: none !important;
  border-width: 1px !important;
}

.swagger-ui .opblock-tag {
  color: var(--tapiz-txt-1) !important;
  border-bottom-color: var(--tapiz-border) !important;
  font-family: "IBM Plex Mono", ui-monospace, monospace;
}

.swagger-ui .opblock .opblock-summary {
  border-color: var(--tapiz-border-hi) !important;
}

.swagger-ui .opblock-section-header,
.swagger-ui .responses-inner h4,
.swagger-ui .responses-inner h5 {
  background: var(--tapiz-ink-300) !important;
  color: var(--tapiz-txt-1) !important;
  border-color: var(--tapiz-border-hi) !important;
}

.swagger-ui .opblock-section-header h4,
.swagger-ui .opblock-section-header label,
.swagger-ui .opblock-section-header span {
  color: var(--tapiz-txt-1) !important;
}

.swagger-ui .opblock .opblock-summary-path {
  color: #e9f4ff !important;
  font-weight: 700 !important;
}

.swagger-ui .opblock .opblock-summary-description {
  color: var(--tapiz-txt-2) !important;
}

.swagger-ui .opblock-description-wrapper,
.swagger-ui .responses-inner h4,
.swagger-ui .responses-inner h5,
.swagger-ui label,
.swagger-ui p,
.swagger-ui td,
.swagger-ui th,
.swagger-ui .parameter__type,
.swagger-ui .parameter__name.required span,
.swagger-ui .tab li {
  color: var(--tapiz-txt-2) !important;
}

.swagger-ui .model-title,
.swagger-ui .response-col_status,
.swagger-ui .response-col_links,
.swagger-ui .parameter__name {
  color: var(--tapiz-txt-1) !important;
}

.swagger-ui .btn,
.swagger-ui input,
.swagger-ui select,
.swagger-ui textarea {
  border-radius: 0 !important;
  box-shadow: none !important;
}

.swagger-ui input,
.swagger-ui textarea,
.swagger-ui select {
  background: var(--tapiz-ink-300) !important;
  color: var(--tapiz-txt-1) !important;
  border-color: var(--tapiz-border-hi) !important;
}

.swagger-ui select {
  appearance: none !important;
  -webkit-appearance: none !important;
  padding-right: 2rem !important;
  background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23ffffff' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.6' d='M6 8l4 4 4-4'/%3E%3C/svg%3E\") !important;
  background-repeat: no-repeat !important;
  background-position: right 0.55rem center !important;
  background-size: 1rem 1rem !important;
}

.swagger-ui .select-label svg,
.swagger-ui .model-box-control:focus svg,
.swagger-ui .model-box-control:hover svg {
  fill: #ffffff !important;
  stroke: #ffffff !important;
}

.swagger-ui .opblock-summary-control,
.swagger-ui .opblock-summary-control svg,
.swagger-ui .opblock-summary-control svg path,
.swagger-ui .opblock-summary-control svg polyline,
.swagger-ui .opblock-summary-control svg polygon,
.swagger-ui .opblock-tag svg,
.swagger-ui .opblock-tag svg path {
  color: #ffffff !important;
  fill: #ffffff !important;
  stroke: #ffffff !important;
}

.swagger-ui .opblock-control-arrow,
.swagger-ui .opblock-control-arrow svg,
.swagger-ui .opblock-control-arrow svg path,
.swagger-ui .opblock-control-arrow svg polyline,
.swagger-ui .opblock-control-arrow svg polygon {
  color: #ffffff !important;
  fill: #ffffff !important;
  stroke: #ffffff !important;
}

.swagger-ui .tab li {
  color: var(--tapiz-txt-2) !important;
}

.swagger-ui .tab li.active {
  color: var(--tapiz-txt-1) !important;
  border-bottom-color: var(--tapiz-primary-300) !important;
}

.swagger-ui .response-control-media-type__accept-message {
  color: var(--tapiz-primary-300) !important;
}

.swagger-ui .response-col_status,
.swagger-ui .response-col_description,
.swagger-ui .response-col_links,
.swagger-ui .parameters-col_name,
.swagger-ui .parameters-col_description {
  color: var(--tapiz-txt-1) !important;
}

.swagger-ui table thead tr th,
.swagger-ui table thead tr td {
  color: var(--tapiz-txt-1) !important;
  border-color: var(--tapiz-border) !important;
}

.swagger-ui .btn.execute {
  background: var(--tapiz-primary-500) !important;
  border-color: var(--tapiz-primary-700) !important;
  color: #001218 !important;
  font-weight: 700;
}

.swagger-ui .btn.try-out__btn,
.swagger-ui .btn.cancel,
.swagger-ui .btn.authorize {
  border-color: var(--tapiz-border-hi) !important;
  color: var(--tapiz-txt-1) !important;
  background: var(--tapiz-ink-300) !important;
}

.swagger-ui .btn.cancel {
  background: color-mix(in srgb, var(--tapiz-warn) 14%, var(--tapiz-ink-300)) !important;
  border-color: color-mix(in srgb, var(--tapiz-warn) 45%, var(--tapiz-border-hi)) !important;
  color: #ffd5c7 !important;
}

.swagger-ui .btn.cancel:hover {
  background: color-mix(in srgb, var(--tapiz-warn) 20%, var(--tapiz-ink-300)) !important;
}

.swagger-ui .btn.authorize svg {
  fill: var(--tapiz-primary-300) !important;
}

.swagger-ui .highlight-code,
.swagger-ui pre,
.swagger-ui .microlight {
  background: var(--tapiz-ink-300) !important;
  border-radius: 0 !important;
  color: #d7e6ff !important;
}

.swagger-ui .opblock-get {
  background: color-mix(in srgb, var(--tapiz-primary-500) 12%, transparent);
  border-color: color-mix(in srgb, var(--tapiz-primary-500) 55%, var(--tapiz-border));
}

.swagger-ui .opblock-post {
  background: color-mix(in srgb, var(--tapiz-signal-400) 12%, transparent);
  border-color: color-mix(in srgb, var(--tapiz-signal-400) 55%, var(--tapiz-border));
}

.swagger-ui .opblock-delete {
  background: color-mix(in srgb, var(--tapiz-warn) 12%, transparent);
  border-color: color-mix(in srgb, var(--tapiz-warn) 55%, var(--tapiz-border));
}

.swagger-ui .opblock-put,
.swagger-ui .opblock-patch {
  background: color-mix(in srgb, #fbbf24 12%, transparent);
  border-color: color-mix(in srgb, #fbbf24 55%, var(--tapiz-border));
}
</style>

<script>
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function formatUptime(seconds) {
  if (!Number.isFinite(seconds)) return '-';
  const s = Math.floor(seconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return d + 'd ' + h + 'h';
  if (h > 0) return h + 'h ' + m + 'm';
  return m + 'm';
}

window.onload = () => {
  window.ui = SwaggerUIBundle({
    dom_id: '#swagger-ui',
    url: '/api/openapi.json',
    deepLinking: true,
    docExpansion: 'list',
    displayRequestDuration: true,
    persistAuthorization: true,
    filter: true,
    tryItOutEnabled: true,
    tagsSorter: ${tagsSorter()},
    operationsSorter: ${operationsSorter()},
  });
};

(async function () {
  const badge = document.getElementById('tapiz-status');
  const dot = document.getElementById('health-dot');

  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    const ok = res.ok && data && data.status === 'healthy';

    if (badge) {
      badge.textContent = ok ? 'UP' : 'DEGRADED';
      badge.classList.add(ok ? 'ok' : 'fail');
    }
    if (dot) dot.classList.add(ok ? 'ok' : 'fail');

    setText('health-title', ok ? 'All systems operational' : 'System health degraded');
    setText('health-time', data?.timestamp ? new Date(data.timestamp).toLocaleString() : '-');

    setText('h-service', data?.service ?? '-');
    setText('h-env', data?.environment ?? '-');
    setText('h-db', data?.database?.status ?? '-');
    setText('h-latency', Number.isFinite(data?.database?.latency_ms) ? (String(data.database.latency_ms) + ' ms') : '-');
    setText('h-uptime', formatUptime(data?.uptime));
    setText('h-heap', Number.isFinite(data?.memory?.heap_used_mb) ? (String(data.memory.heap_used_mb) + ' MB') : '-');
  } catch {
    if (badge) {
      badge.textContent = 'DOWN';
      badge.classList.add('fail');
    }
    if (dot) dot.classList.add('fail');
    setText('health-title', 'Health endpoint unavailable');
    setText('health-time', '-');
  }
})();
</script>
`;
}
