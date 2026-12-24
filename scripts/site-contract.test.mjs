import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildSiteDocs } from './build-site-docs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadSiteGlobals() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'site', 'releases.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'site', 'docs-manifest.js'), 'utf8'), ctx);
  return ctx.window;
}

test('site/index.html has unique DOM IDs, official icon, non-lazy QRs, and required anchors', () => {
  const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  const idCounts = new Map();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    idCounts.set(m[1], (idCounts.get(m[1]) || 0) + 1);
  }
  const dups = [...idCounts.entries()].filter(([, n]) => n > 1);
  assert.deepEqual(dups, [], `Duplicate DOM IDs found: ${JSON.stringify(dups)}`);

  for (const requiredId of [
    'overview', 'install', 'catalog', 'learn', 'roadmap', 'changelog', 'faq', 'guestbook', 'community',
    'sitePulse', 'vercount_value_site_pv', 'vercount_value_site_uv', 'hud-telemetry-online', 'hud-telemetry-today',
    'docViewer', 'qrLightbox', 'jumpTop', 'jumpBottom',
  ]) {
    assert.ok(html.includes(`id="${requiredId}"`), `Missing required element #${requiredId}`);
  }

  assert.equal(/<img\b[^>]*?(?:wechat|wxPay|zfb|qr)[^>]*?loading=["']lazy["']/i.test(html), false, 'QR images must not use loading="lazy"');
  assert.ok(html.includes('href="assets/maple-skills-icon.svg"'), 'Favicon must reference official brand SVG');
  assert.ok(html.includes('src="assets/maple-skills-icon.svg"'), 'Header logo must reference official brand SVG');
  assert.ok(html.includes('name="gbTarget"'), 'Guestbook must include GitHub/Gitee target radio selector');
});

test('telemetry and star counters are static cards in the overview section', () => {
  const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'site', 'site.css'), 'utf8');
  const overview = /<section id="overview"[\s\S]*?<\/section>/.exec(html);
  assert.ok(overview, 'Missing #overview section');
  for (const id of ['sitePulse', 'starPulse', 'ghStars', 'vercount_value_site_pv', 'vercount_value_site_uv', 'hud-telemetry-online', 'hud-telemetry-today']) {
    assert.ok(overview[0].includes(`id="${id}"`), `#${id} must live inside #overview`);
  }
  assert.equal(overview[0].includes('hud-telemetry-pv'), false, 'View counters must come from Vercount spans, not Worker HUD ids');
  assert.equal(overview[0].includes('hud-telemetry-uv'), false, 'Visitor counts must come from Vercount spans, not Worker HUD ids');
  assert.equal(overview[0].includes('vercount_value_page_pv'), false, 'Per-page views are intentionally not rendered on this site');
  const footer = /<footer\b[^>]*>[\s\S]*?<\/footer>/.exec(html);
  assert.ok(footer, 'Missing site footer');
  assert.equal(footer[0].includes('id="sitePulse"'), false, '#sitePulse must not live inside the footer');
  assert.match(html, /id="sitePulse" class="site-pulse pulse-overview"/, '#sitePulse must be a static overview card');
  assert.match(overview[0], /id="sitePulse"[^>]*data-state="loading"[^>]*data-online="idle"[^>]*data-vercount="loading"/, '#sitePulse must start in loading/idle state for both sources');
  assert.ok(overview[0].includes('class="online-dot"'), 'HUD must include the online status dot');
  assert.equal(/\.site-pulse\.site-hud\s*\{/.test(css), false, 'floating HUD styles must be removed');
  assert.match(css, /\.site-pulse\.pulse-overview,\s*\.star-pulse\s*\{[^}]*border/, 'overview cards must be statically styled');
  assert.match(css, /\.site-pulse\[data-online="live"\]\s+\.online-dot/, 'online dot must have a live state style');
  assert.match(css, /\.site-pulse\[data-online="idle"\]\s+\.online-dot/, 'online dot must have an idle (gray, no animation) state style');
  assert.match(css, /\.site-pulse\[data-vercount="offline"\]\s+\.pulse-vercount/, 'Vercount offline state must dim only its own counters');
  assert.match(css, /\.site-pulse\[data-state="offline"\]\s+#hud-telemetry-online/, 'Worker offline state must dim only the online/today counters');
  assert.match(css, /\.site-pulse\[data-state="offline"\]\s+#hud-telemetry-today/, 'Worker offline state must dim the today counter as well');
  const js = fs.readFileSync(path.join(ROOT, 'site', 'site.js'), 'utf8');
  // Vercount retains the view counters
  assert.ok(js.includes('events.vercount.one/js') && js.includes('cn.vercount.one/js'), 'Vercount primary + fallback endpoints must be retained for view counters');
  assert.ok(js.includes('vercount_value_site_pv') && js.includes('vercount_value_site_uv'), 'Vercount counters must be wired for site visits and visitors');
  assert.equal(js.includes('vercount_value_page_pv'), false, 'Per-page Vercount counter must be removed');
  // Worker drives online presence and today visitors
  assert.ok(js.includes('https://stats.hongmaple.top'), 'Online presence must read from the first-party stats Worker');
  assert.ok(js.includes("TELEMETRY_SITE = 'skills'"), 'Telemetry must be scoped to the skills site ledger');
  assert.ok(js.includes("'/api/' + mode"), 'Telemetry must build stats/hit/ping endpoints dynamically');
  assert.match(js, /hit \? 'hit' : 'stats'/, 'Telemetry must issue POST /api/hit for new sessions and fall back to GET /api/stats');
  assert.ok(js.includes("fetchTelemetry('ping')"), 'Telemetry must support heartbeat POST /api/ping');
  assert.ok(js.includes('j.site !== TELEMETRY_SITE'), 'Client must validate the returned site ledger');
  assert.ok(js.includes('onlineCapped'), 'Client must render capped online counts as 1000+');
  assert.match(js, /setAttribute\('data-online'/, 'Online dot must reflect live/idle state');
  assert.match(js, /setAttribute\('data-state'/, 'Online state must reflect loading/ready/offline');
  assert.ok(js.includes("getElementById('hud-telemetry-online')"), 'Worker telemetry must paint the online cell');
  assert.ok(js.includes("getElementById('hud-telemetry-today')"), 'Worker telemetry must paint today visitors from todayUv');
  assert.equal(js.includes('hud-telemetry-pv') || js.includes('hud-telemetry-uv'), false, 'Worker telemetry must not paint Vercount view/visitor counters');
  assert.ok(js.includes('img.shields.io/github/stars/'), 'Star count must primarily use shields.io server-cached JSON (GitHub anonymous API is rate-limited)');
  assert.ok(js.includes('api.github.com/repos/'), 'Star count must fall back to the public GitHub API');
});

test('brand SVG and sponsorship/WeChat QR assets exist and brand icon matches source SHA-256', () => {
  const srcHash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'assets', 'brand', 'maple-skills-icon.svg'))).digest('hex');
  const dstHash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'site', 'assets', 'maple-skills-icon.svg'))).digest('hex');
  assert.equal(dstHash, srcHash, 'site/assets/maple-skills-icon.svg must match assets/brand/maple-skills-icon.svg');

  for (const rel of ['site/assets/wxPay.jpg', 'site/assets/zfb.jpg', 'site/assets/wechat-mp.png', 'site/assets/preview-en.svg', 'site/assets/preview-zh.svg']) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing asset: ${rel}`);
  }
});

test('site/releases.js matches package.json version and maintains bilingual roadmap parity', () => {
  const win = loadSiteGlobals();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', 'agent-skills', 'package.json'), 'utf8'));
  const roadmapMd = fs.readFileSync(path.join(ROOT, 'ROADMAP.md'), 'utf8').replace(/`/g, '');
  assert.equal(win.MAPLE_SKILLS_RELEASES.current, pkg.version);

  const seenIds = new Set();
  for (const phase of ['now', 'next', 'later']) {
    for (const item of win.MAPLE_SKILLS_RELEASES.roadmap[phase] || []) {
      assert.ok(item.id && !seenIds.has(item.id), `Roadmap item id missing or duplicate: ${item.id}`);
      seenIds.add(item.id);
      assert.ok(['active', 'released', 'planned'].includes(item.status), `Invalid status for ${item.id}: ${item.status}`);
      assert.deepEqual(Object.keys(item.zh).sort(), Object.keys(item.en).sort(), `Roadmap i18n keys mismatch on ${item.id}`);
      assert.ok(roadmapMd.includes(item.zh.title), `ROADMAP.md missing zh title: ${item.zh.title}`);
      assert.ok(roadmapMd.includes(item.en.title), `ROADMAP.md missing en title: ${item.en.title}`);
    }
  }
});

test('site/site.js I18N zh/en keys match identically and cover every data-i18n* attribute in index.html', () => {
  const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  const siteJs = fs.readFileSync(path.join(ROOT, 'site', 'site.js'), 'utf8');
  const m = /var\s+I18N\s*=\s*(\{[\s\S]*?\n  \});/.exec(siteJs);
  assert.ok(m, 'Could not locate I18N dictionary in site/site.js');
  const i18n = vm.runInNewContext(`(${m[1]})`);
  const zhKeys = Object.keys(i18n.zh).sort();
  const enKeys = Object.keys(i18n.en).sort();
  assert.deepEqual(zhKeys, enKeys, 'zh and en I18N keys must match 1:1');

  for (const attrMatch of html.matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)) {
    const key = attrMatch[1];
    assert.ok(Object.hasOwn(i18n.zh, key), `Missing i18n.zh key for HTML attribute: ${key}`);
    assert.ok(Object.hasOwn(i18n.en, key), `Missing i18n.en key for HTML attribute: ${key}`);
  }
});

test('docs-manifest.js indexes all 10 catalog skills and pre-rendered pages are up to date', () => {
  const win = loadSiteGlobals();
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', 'agent-skills', 'skills-catalog.json'), 'utf8'));
  assert.equal(win.MAPLE_SKILLS_CATALOG.length, catalog.skills.length);
  for (const skill of catalog.skills) {
    const slug = `skill-${skill.id}`;
    assert.ok(win.MAPLE_SKILLS_DOCS.docs.some((d) => d.slug === slug), `docs-manifest.js missing ${slug}`);
    assert.equal(fs.existsSync(path.join(ROOT, 'site', 'pages', `${slug}.js`)), true, `Missing pre-rendered page site/pages/${slug}.js`);
  }
  const checkRes = buildSiteDocs({ check: true });
  assert.equal(checkRes.ok, true, `buildSiteDocs --check failed: ${checkRes.errors.join('; ')}`);
});
