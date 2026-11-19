// Actual cold /login JS cost, including its lazy route, SDK and locale imports.
// Run after a production build; requires `npx playwright install chromium` once.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
// Optional args: build folder and HTML entry (defaults: dist, index.html). Every page navigation is
// answered with that entry, as the SPA fallback would.
const [outDir = 'dist', htmlName = 'index.html'] = process.argv.slice(2);
const entryFallback = {
  name: 'audit-entry-fallback',
  configurePreviewServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.method === 'GET' && req.headers.accept?.includes('text/html')) req.url = `/${htmlName}`;
      next();
    });
  },
};
const server = await preview({
  root, configFile: false, build: { outDir }, plugins: htmlName === 'index.html' ? [] : [entryFallback],
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  const address = server.httpServer.address();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ colorScheme: 'dark' });
  const scripts = new Map();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.pathname.endsWith('.js') && url.hostname === '127.0.0.1') scripts.set(url.href, response.body());
  });
  // Telemetry and API calls are outside this static-asset audit. Do not emit test visits to production.
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto(`http://127.0.0.1:${address.port}/login`);
  await page.locator('input[type=email]').waitFor({ timeout: 15000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 });
  const bodies = await Promise.all(scripts.values());
  const raw = bodies.reduce((n, body) => n + body.length, 0);
  const gzip = bodies.reduce((n, body) => n + gzipSync(body).length, 0);
  // Login must not pay for generated clients used only by authenticated feature routes.
  const forbidden = ['/admin/plans', '/admin/licenses', '/mailbox/accounts', '/exams/papers/'];
  const eagerApis = forbidden.filter(marker => bodies.some(body => body.includes(marker)));
  console.log(`Cold /login: ${bodies.length} JS files, ${(raw / 1024).toFixed(0)} KiB raw, ${(gzip / 1024).toFixed(0)} KiB gzip.`);
  if (eagerApis.length) throw new Error(`Unrelated API clients loaded on login: ${eagerApis.join(', ')}`);
  if (errors.length || gzip > 550 * 1024 || bodies.length > 130) {
    throw new Error(`Login budget exceeded (550 KiB gzip / 130 JS files), or runtime errors: ${errors.join('; ')}`);
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
