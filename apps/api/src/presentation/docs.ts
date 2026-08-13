export type RouteDescriptor = {
  method?: string;
  path?: string;
};

type DocsOptions = {
  apiVersion: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function cleanMethod(method: string | undefined): string {
  const m = (method ?? "GET").toUpperCase();
  if (m === "ALL") return "ANY";
  return m;
}

function cleanPath(path: string | undefined): string {
  if (!path) return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

function dedupeAndSort(routes: ReadonlyArray<RouteDescriptor>): Array<{ method: string; path: string }> {
  const unique = new Map<string, { method: string; path: string }>();

  for (const route of routes) {
    const method = cleanMethod(route.method);
    const path = cleanPath(route.path);

    if (
      path === "/" ||
      path === "/api/docs" ||
      path === "/api/openapi.json" ||
      path === "/api/swagger" ||
      path === "*" ||
      path === "/*"
    ) continue;

    const key = `${method} ${path}`;
    if (!unique.has(key)) unique.set(key, { method, path });
  }

  return [...unique.values()].sort((a, b) => {
    if (a.path === b.path) return a.method.localeCompare(b.method);
    return a.path.localeCompare(b.path);
  });
}

function groupName(path: string): string {
  const chunks = path.split("/").filter(Boolean);
  if (chunks.length === 0) return "root";
  if (chunks[0] !== "api") return chunks[0];
  return chunks[1] ?? "api";
}

function methodClass(method: string): string {
  switch (method) {
    case "GET": return "m-get";
    case "POST": return "m-post";
    case "PUT": return "m-put";
    case "PATCH": return "m-patch";
    case "DELETE": return "m-delete";
    default: return "m-any";
  }
}

function renderRouteRows(routes: Array<{ method: string; path: string }>): string {
  if (routes.length === 0) {
    return `<tr><td colspan="3" class="empty">No routes found.</td></tr>`;
  }

  return routes
    .map((route) => {
      const group = groupName(route.path);
      return `
<tr>
  <td><span class="method ${methodClass(route.method)}">${escapeHtml(route.method)}</span></td>
  <td><code>${escapeHtml(route.path)}</code></td>
  <td>${escapeHtml(group)}</td>
</tr>`;
    })
    .join("\n");
}

export function buildDocsHtml(routes: ReadonlyArray<RouteDescriptor>, options: DocsOptions): string {
  const normalized = dedupeAndSort(routes);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Tapiz REST API Docs</title>
<style>
:root {
  --bg: #0b1220;
  --panel: #111a2b;
  --border: #1f2c44;
  --text: #dbeafe;
  --muted: #93a4c3;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: "Segoe UI", Arial, sans-serif;
  background: radial-gradient(circle at top left, #13203a, var(--bg));
  color: var(--text);
}
.container {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}
h1 { margin: 0 0 8px; }
.subtitle { margin: 0 0 20px; color: var(--muted); }
.meta {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin: 0 0 16px;
}
.chip {
  font-size: 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 6px 10px;
  background: #0e1728;
}
.chip a {
  color: #7dd3fc;
  text-decoration: none;
}
.ok { color: #6ee7b7; }
.fail { color: #fda4af; }
.panel {
  background: color-mix(in srgb, var(--panel) 92%, black);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}
table {
  width: 100%;
  border-collapse: collapse;
}
thead {
  background: #0e1728;
}
th, td {
  text-align: left;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
}
code { color: #bfdbfe; }
.empty { color: var(--muted); text-align: center; }
.method {
  display: inline-block;
  min-width: 64px;
  text-align: center;
  font-weight: 700;
  border-radius: 8px;
  padding: 4px 8px;
  border: 1px solid transparent;
}
.m-get { background: #062535; color: #67e8f9; border-color: #0e7490; }
.m-post { background: #052e1e; color: #6ee7b7; border-color: #047857; }
.m-put { background: #3a2508; color: #fdba74; border-color: #c2410c; }
.m-patch { background: #2e1065; color: #c4b5fd; border-color: #7c3aed; }
.m-delete { background: #3f0c17; color: #fda4af; border-color: #be123c; }
.m-any { background: #1f2937; color: #d1d5db; border-color: #4b5563; }
footer {
  margin-top: 14px;
  font-size: 12px;
  color: var(--muted);
}
</style>
</head>
<body>
  <div class="container">
    <h1>Tapiz REST API</h1>
    <p class="subtitle">Auto-generated route index from registered Hono routes.</p>
    <div class="meta">
      <span class="chip">API version: <strong>${escapeHtml(options.apiVersion)}</strong></span>
      <span class="chip">Status: <strong id="api-status">Checking...</strong></span>
      <span class="chip"><a href="/api/swagger">Swagger UI</a></span>
      <span class="chip"><a href="/api/openapi.json">OpenAPI JSON</a></span>
    </div>
    <div class="panel">
      <table>
        <thead>
          <tr>
            <th>Method</th>
            <th>Path</th>
            <th>Group</th>
          </tr>
        </thead>
        <tbody>
          ${renderRouteRows(normalized)}
        </tbody>
      </table>
    </div>
    <footer>Total routes: ${normalized.length}</footer>
  </div>
  <script>
    (async function () {
      const statusEl = document.getElementById("api-status");
      if (!statusEl) return;
      try {
        const res = await fetch("/api/health");
        statusEl.textContent = res.ok ? "UP" : "DEGRADED";
        statusEl.className = res.ok ? "ok" : "fail";
      } catch {
        statusEl.textContent = "DOWN";
        statusEl.className = "fail";
      }
    })();
  </script>
</body>
</html>`;
}
