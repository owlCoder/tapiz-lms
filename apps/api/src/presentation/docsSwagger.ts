import { BRAND } from "../shared/brand";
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
  const cssLinks = asset.css.map((url) => `<link rel="stylesheet" href="${url}" />`).join("\n");
  const jsScripts = asset.js.map((url) => `<script src="${url}" crossorigin="anonymous"></script>`).join("\n");

  return `
<div class="tapiz-docs-shell">
  <header class="tapiz-topbar">
    <a class="tapiz-brand" href="/api/docs" aria-label="Tapiz LMS documentation home">
      <span class="tapiz-brand-mark" aria-hidden="true">T</span>
      <span><strong>Tapiz LMS</strong><small>REST API documentation</small></span>
    </a>
    <nav class="tapiz-links" aria-label="Documentation links">
      <span class="tapiz-environment"><span class="tapiz-live-dot"></span> <span id="tapiz-environment-label">Operational</span></span>
      <a href="/api/openapi.json" target="_blank" rel="noreferrer">OpenAPI JSON <span aria-hidden="true">↗</span></a>
      <a href="/api/health" target="_blank" rel="noreferrer">Health <span aria-hidden="true">↗</span></a>
    </nav>
  </header>

  <main>
    <section class="tapiz-hero">
      <div class="tapiz-hero-copy">
        <p class="tapiz-eyebrow">REST API · OPENAPI 3</p>
        <h1>Build with the Tapiz platform.</h1>
        <p class="tapiz-hero-description">Explore endpoints, inspect schemas and try authenticated requests from one live API contract.</p>
        <div class="tapiz-hero-actions">
          <a class="tapiz-primary-action" href="#api-reference">Explore API <span aria-hidden="true">↓</span></a>
          <a class="tapiz-secondary-action" href="/api/openapi.json" target="_blank" rel="noreferrer">Download schema</a>
          <span class="tapiz-version">v${apiVersion}</span>
        </div>
      </div>
      <div class="tapiz-hero-art" aria-hidden="true"><span class="art-orbit orbit-one"></span><span class="art-orbit orbit-two"></span><span class="art-core">API</span></div>
    </section>

    <section class="tapiz-health" id="tapiz-health" aria-label="API health">
      <div class="health-heading">
        <div><p class="tapiz-eyebrow">SERVICE STATUS</p><h2 id="health-title">Checking service health</h2></div>
        <div class="health-state"><span id="health-dot" class="health-dot"></span><span id="tapiz-status">CHECKING</span><span id="health-time">-</span></div>
      </div>
      <div class="health-grid">
        <article class="health-card"><span class="k">Service</span><strong id="h-service">-</strong></article>
        <article class="health-card"><span class="k">API version</span><strong id="h-env">-</strong></article>
        <article class="health-card"><span class="k">Database</span><strong id="h-db">-</strong></article>
        <article class="health-card"><span class="k">DB latency</span><strong id="h-latency">-</strong></article>
        <article class="health-card"><span class="k">Cache</span><strong id="h-cache">-</strong></article>
        <article class="health-card"><span class="k">Cache latency</span><strong id="h-cache-latency">-</strong></article>
      </div>
    </section>

    <section class="tapiz-api-surface" id="api-reference" aria-label="API reference">
      <div class="tapiz-section-heading">
        <div><p class="tapiz-eyebrow">REFERENCE</p><h2>API operations</h2></div>
        <p>Use the filter to find a route, expand an operation for parameters and choose <strong>Try it out</strong> to send a request.</p>
      </div>
      <div id="swagger-ui"></div>
    </section>
  </main>
  <footer class="tapiz-footer">
    <a href="${BRAND.websiteUrl}" target="_blank" rel="noreferrer">${BRAND.poweredBy}</a>
    <a href="mailto:${BRAND.supportEmail}">${BRAND.supportEmail}</a>
  </footer>
</div>

${cssLinks}
${jsScripts}

<style>
:root { color-scheme: light; --tapiz-ink:#10213f; --tapiz-muted:#66748e; --tapiz-soft:#f5f7fb; --tapiz-surface:#fff; --tapiz-border:#e4e9f2; --tapiz-primary:#365cf5; --tapiz-teal:#10a99a; --tapiz-danger:#d14343; --tapiz-shadow:0 18px 45px rgba(24,44,83,.08); }
* { box-sizing:border-box; }
html { scroll-behavior:smooth; }
html,body { margin:0; background:var(--tapiz-soft); color:var(--tapiz-ink); font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
body { min-width:320px; }
.tapiz-footer { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 24px; padding:24px 18px; font-size:13px; }
.tapiz-footer a { color:var(--tapiz-ink); font-weight:600; }
a { color:inherit; }
.tapiz-topbar { position:sticky; top:0; z-index:1000; display:flex; align-items:center; justify-content:space-between; gap:24px; min-height:72px; padding:14px clamp(18px,4vw,56px); border-bottom:1px solid rgba(228,233,242,.9); background:rgba(255,255,255,.88); backdrop-filter:blur(18px); }
.tapiz-brand { display:inline-flex; align-items:center; gap:11px; text-decoration:none; }
.tapiz-brand-mark { display:grid; width:34px; height:34px; place-items:center; border-radius:11px; color:#fff; font-weight:800; background:linear-gradient(145deg,#4c72ff,#253fc2); box-shadow:0 8px 18px rgba(54,92,245,.25); }
.tapiz-brand strong,.tapiz-brand small { display:block; }
.tapiz-brand strong { font-size:14px; letter-spacing:-.01em; }
.tapiz-brand small { margin-top:2px; color:var(--tapiz-muted); font-size:11px; }
.tapiz-links { display:flex; align-items:center; gap:18px; color:var(--tapiz-muted); font-size:12px; }
.tapiz-links a { text-decoration:none; font-weight:650; }
.tapiz-links a:hover { color:var(--tapiz-primary); }
.tapiz-environment { display:inline-flex; align-items:center; gap:7px; padding:7px 10px; border:1px solid #dcefe9; border-radius:999px; color:#147b70; background:#f0fbf8; font-weight:700; }
.tapiz-live-dot { width:7px; height:7px; border-radius:50%; background:var(--tapiz-teal); box-shadow:0 0 0 4px rgba(16,169,154,.12); }
main { overflow:hidden; }
.tapiz-hero { position:relative; display:flex; align-items:center; justify-content:space-between; gap:40px; min-height:330px; padding:64px clamp(18px,8vw,128px) 60px; color:#fff; background:radial-gradient(circle at 78% 10%,rgba(111,151,255,.42),transparent 32%),linear-gradient(125deg,#152c59 0%,#213b7e 52%,#385bd4 100%); }
.tapiz-hero-copy { position:relative; z-index:1; max-width:650px; }
.tapiz-eyebrow { margin:0 0 10px; color:var(--tapiz-primary); font-size:10px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; }
.tapiz-hero .tapiz-eyebrow { color:#aabfff; }
.tapiz-hero h1 { max-width:610px; margin:0; font-size:clamp(32px,5vw,58px); line-height:1.04; letter-spacing:-.045em; }
.tapiz-hero-description { max-width:540px; margin:18px 0 0; color:#d4def7; font-size:16px; line-height:1.6; }
.tapiz-hero-actions { display:flex; align-items:center; flex-wrap:wrap; gap:12px; margin-top:28px; }
.tapiz-primary-action,.tapiz-secondary-action { display:inline-flex; align-items:center; gap:8px; padding:10px 15px; border-radius:10px; font-size:12px; font-weight:750; text-decoration:none; }
.tapiz-primary-action { color:#152858; background:#fff; box-shadow:0 10px 22px rgba(12,24,63,.18); }
.tapiz-secondary-action { border:1px solid rgba(255,255,255,.35); color:#fff; background:rgba(255,255,255,.08); }
.tapiz-primary-action:hover,.tapiz-secondary-action:hover { transform:translateY(-1px); }
.tapiz-version { color:#c4d1f1; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; }
.tapiz-hero-art { position:relative; width:260px; height:210px; margin-right:4vw; opacity:.95; }
.art-orbit { position:absolute; inset:12% 0; border:1px solid rgba(255,255,255,.27); border-radius:50%; transform:rotate(-27deg); }
.orbit-two { inset:0 14%; transform:rotate(58deg); }
.art-core { position:absolute; top:50%; left:50%; display:grid; width:90px; height:90px; place-items:center; border:1px solid rgba(255,255,255,.5); border-radius:28px; color:#fff; background:rgba(255,255,255,.16); box-shadow:0 20px 40px rgba(7,20,61,.24); font-size:18px; font-weight:850; letter-spacing:.1em; transform:translate(-50%,-50%) rotate(-8deg); }
.tapiz-health,.tapiz-api-surface { width:min(1240px,calc(100% - 36px)); margin:28px auto 0; }
.tapiz-health { padding:26px; border:1px solid var(--tapiz-border); border-radius:18px; background:var(--tapiz-surface); box-shadow:var(--tapiz-shadow); }
.health-heading,.tapiz-section-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:20px; }
.health-heading h2,.tapiz-section-heading h2 { margin:0; font-size:20px; letter-spacing:-.025em; }
.health-state { display:inline-flex; align-items:center; gap:8px; color:var(--tapiz-muted); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; }
.health-dot { width:9px; height:9px; border-radius:50%; background:#a7b2c7; }
.health-dot.ok { background:var(--tapiz-teal); box-shadow:0 0 0 5px rgba(16,169,154,.12); }
.health-dot.fail { background:var(--tapiz-danger); box-shadow:0 0 0 5px rgba(209,67,67,.12); }
.tapiz-status { font-weight:800; letter-spacing:.08em; }
.tapiz-status.ok { color:var(--tapiz-teal); }
.tapiz-status.fail { color:var(--tapiz-danger); }
#health-time { color:#9aa6bb; }
.health-grid { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px; margin-top:22px; }
.health-card { min-height:70px; padding:13px 14px; border:1px solid var(--tapiz-border); border-radius:12px; background:#fbfcfe; }
.health-card .k { display:block; margin-bottom:7px; color:var(--tapiz-muted); font-size:10px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }
.health-card strong { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; }
.tapiz-api-surface { margin-top:48px; margin-bottom:70px; }
.tapiz-section-heading { align-items:end; margin-bottom:18px; }
.tapiz-section-heading>p { max-width:460px; margin:0; color:var(--tapiz-muted); font-size:12px; line-height:1.55; text-align:right; }
.tapiz-section-heading strong { color:var(--tapiz-ink); }
.swagger-ui { color:var(--tapiz-ink); font-family:inherit; }
.swagger-ui .topbar,.swagger-ui .scheme-container,.swagger-ui .information-container { display:none; }
.swagger-ui .wrapper { max-width:none; padding:0; }
.swagger-ui .filter-container { padding:0 0 18px; }
.swagger-ui .filter .operation-filter-input { width:100%; max-width:none; padding:12px 14px; border:1px solid var(--tapiz-border); border-radius:10px; background:#fff; box-shadow:none; color:var(--tapiz-ink); font-size:13px; }
.swagger-ui .opblock-tag { margin:22px 0 10px; padding:13px 16px; border:1px solid var(--tapiz-border); border-radius:12px; background:#fff; color:var(--tapiz-ink); font-size:15px; box-shadow:0 4px 14px rgba(24,44,83,.04); }
.swagger-ui .opblock-tag small,.swagger-ui .opblock-tag small em { color:var(--tapiz-muted)!important; }
.swagger-ui .opblock { margin:0 0 10px; border:1px solid var(--tapiz-border); border-radius:12px; background:#fff; box-shadow:0 4px 14px rgba(24,44,83,.035); overflow:hidden; }
.swagger-ui .opblock .opblock-summary { padding:10px 14px; border:0; }
.swagger-ui .opblock .opblock-summary-path { color:var(--tapiz-ink)!important; font-weight:750; }
.swagger-ui .opblock .opblock-summary-description,.swagger-ui .opblock-description-wrapper,.swagger-ui p,.swagger-ui label,.swagger-ui td,.swagger-ui th,.swagger-ui .parameter__type,.swagger-ui .parameter__name.required span { color:var(--tapiz-muted)!important; }
.swagger-ui .opblock-summary-method { min-width:66px; border-radius:7px; font-size:10px; box-shadow:none; }
.swagger-ui .opblock-section-header { background:#f7f9fc!important; border-color:var(--tapiz-border)!important; box-shadow:none; }
.swagger-ui .opblock-section-header h4,.swagger-ui .opblock-section-header label,.swagger-ui .opblock-section-header span,.swagger-ui .responses-inner h4,.swagger-ui .responses-inner h5,.swagger-ui .model-title,.swagger-ui .response-col_status,.swagger-ui .response-col_links,.swagger-ui .parameter__name { color:var(--tapiz-ink)!important; }
.swagger-ui input,.swagger-ui textarea,.swagger-ui select { min-height:38px; border:1px solid var(--tapiz-border)!important; border-radius:8px!important; background:#fff!important; color:var(--tapiz-ink)!important; box-shadow:none!important; }
.swagger-ui .btn { border-radius:8px!important; box-shadow:none!important; font-weight:700; }
.swagger-ui .btn.execute { border-color:var(--tapiz-primary)!important; border-radius:8px!important; color:#fff!important; background:var(--tapiz-primary)!important; }
.swagger-ui .btn.try-out__btn,.swagger-ui .btn.cancel,.swagger-ui .btn.authorize { border-color:#ccd5e5!important; color:var(--tapiz-ink)!important; background:#fff!important; }
.swagger-ui .btn.authorize { color:var(--tapiz-primary)!important; }
.swagger-ui .btn.authorize svg { fill:var(--tapiz-primary)!important; }
.swagger-ui .highlight-code,.swagger-ui pre,.swagger-ui .microlight { border-radius:9px!important; background:#14213d!important; color:#dce7ff!important; }
.swagger-ui .model-box { border-radius:9px; background:#f7f9fc; }
.swagger-ui table thead tr th,.swagger-ui table thead tr td { border-color:var(--tapiz-border); color:var(--tapiz-ink)!important; }
.swagger-ui .tab li { color:var(--tapiz-muted)!important; }
.swagger-ui .tab li.active { color:var(--tapiz-primary)!important; border-bottom-color:var(--tapiz-primary)!important; }
.swagger-ui .opblock-get { border-color:#b8e4dc; background:#f3fcfa; }
.swagger-ui .opblock-post { border-color:#b9c9ff; background:#f5f7ff; }
.swagger-ui .opblock-put,.swagger-ui .opblock-patch { border-color:#f1d29a; background:#fffbf3; }
.swagger-ui .opblock-delete { border-color:#efb9b9; background:#fff7f7; }
@media (max-width:900px) { .tapiz-hero-art { width:190px; } .health-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media (max-width:680px) { .tapiz-topbar { align-items:flex-start; flex-direction:column; } .tapiz-links { width:100%; flex-wrap:wrap; gap:10px 14px; } .tapiz-hero { min-height:0; padding:46px 22px; } .tapiz-hero-art { display:none; } .tapiz-health,.tapiz-api-surface { width:min(100% - 24px,1240px); } .tapiz-health { padding:18px; } .health-heading,.tapiz-section-heading { align-items:flex-start; flex-direction:column; } .tapiz-section-heading>p { text-align:left; } .health-state { flex-wrap:wrap; } .health-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
</style>

<script>
function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value; }
function formatUptime(seconds) { if (!Number.isFinite(seconds)) return '-'; const s=Math.floor(seconds), d=Math.floor(s/86400), h=Math.floor((s%86400)/3600), m=Math.floor((s%3600)/60); if(d>0)return d+'d '+h+'h'; if(h>0)return h+'h '+m+'m'; return m+'m'; }
document.querySelector('a[href="/api/health"]')?.setAttribute('href','/api/health/ready');
window.onload = () => { window.ui = SwaggerUIBundle({ dom_id:'#swagger-ui', url:'/api/openapi.json', deepLinking:true, docExpansion:'list', displayRequestDuration:true, persistAuthorization:true, filter:true, tryItOutEnabled:true, tagsSorter:${tagsSorter()}, operationsSorter:${operationsSorter()} }); };
(async function () {
  const badge=document.getElementById('tapiz-status'), dot=document.getElementById('health-dot');
  try {
    const res=await fetch('/api/health/ready'), data=await res.json(), ok=res.ok && data && data.status==='healthy';
    if(badge){badge.textContent=ok?'OPERATIONAL':'DEGRADED';badge.classList.add(ok?'ok':'fail');} if(dot)dot.classList.add(ok?'ok':'fail');
    setText('tapiz-environment-label',ok?'Operational':'Degraded');
    setText('health-title',ok?'All systems operational':'System health needs attention'); setText('health-time',data?.timestamp?new Date(data.timestamp).toLocaleString():'-');
    setText('h-service',data?.service??'tapiz-rest-api'); setText('h-env',data?.version?'v'+data.version:'dev'); setText('h-db',data?.database?.status??'-');
    setText('h-latency',Number.isFinite(data?.database?.latency_ms)?String(data.database.latency_ms)+' ms':'-'); setText('h-cache',data?.cache?.status??'-'); setText('h-cache-latency',Number.isFinite(data?.cache?.latency_ms)?String(data.cache.latency_ms)+' ms':'-');
  } catch { if(badge){badge.textContent='UNAVAILABLE';badge.classList.add('fail');} if(dot)dot.classList.add('fail'); setText('tapiz-environment-label','Unavailable'); setText('health-title','Health endpoint unavailable'); }
})();
</script>
`;
}
