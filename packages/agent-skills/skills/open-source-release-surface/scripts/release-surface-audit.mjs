#!/usr/bin/env node
/**
 * open-source-release-surface 只读合规审计脚本（零 npm 依赖 ESM，Node >= 18）
 * 覆盖开源发布面 R1–R13 核心机检项，并内置 --negative-test 负向自测：
 *   1. R1 双轨协议：根 LICENSE 含 Community License v2.0 / PolyForm Perimeter、无旧 Noncommercial 残留、
 *      与 packages/<pkg>/LICENSE 及 plugins/<pkg>/LICENSE 逐字节 SHA-256 一致、package.json#license 为 SEE LICENSE IN LICENSE
 *   2. R2 / R5 三份 README 与双官网：检查 README.md / .github/README.md / .github/README.zh-CN.md、
 *      顶部 30 行含作者官网 (https://scale-os.hongmaple.top/) 与独立项目官网、零作者错拼
 *   3. R4 社区命名与旧条款清理：扫描废弃称呼（License & Support / Author & Sponsorship / 许可与支持 / 非商用免费）
 *   4. R6 / R9 版本三方一致与文件完备：ROADMAP.md & CHANGELOG.md 存在；package.json#version == CHANGELOG 最新段 == docs/releases.js#current
 *   5. R3 / R5 / R10 官网静态核查（当 docs/index.html 存在时）：无重复 DOM id、二维码图禁用 loading="lazy"、核心锚点存在
 *   6. 工作区干净度与 docs/ 临时截图残留检查
 *   7. R12 CI-First 发版防线、Secrets 初始化与双托管部署契约
 *   8. R11 子包 dist 零本机路径泄漏
 *   9. R5 多开发者贡献者展示（列表 / 头像 / 作者仓库地址）
 *  10. R13 伙伴轮播层序（sticky + 实色底）、公告条不置顶、首帧作者官网与数据源作者条目（检出轮播时启用）
 *
 * 用法：
 *   node scripts/release-surface-audit.mjs --root <项目根目录> [--json]
 *   node scripts/release-surface-audit.mjs --negative-test [--json]
 */

import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BOT_AUTHOR_RE = /\[bot\]|^dependabot$|^renovate$|^github-actions$|^codecov$|^snyk-bot$/i;

const AUTHOR_WEBSITE = 'https://scale-os.hongmaple.top/';
const BAD_AUTHOR_RE = /huangmaple|黄枫/i;
const ALLOW_MENTION_RE = /严禁|禁写|禁止|不要写|不得出现|错误作者|错拼|不再使用|废弃|历史|已过时|v1\.x|forbid|typo|BAD_AUTHOR/i;
const LEGACY_TERMS_RE = /\bLicense\s*&\s*Support\b|\bAuthor\s*&\s*Sponsorship\b|许可与支持|作者与打赏支持|非商用免费|\bPolyForm\s+Noncommercial\b/i;

function parseArgs(argv) {
  const opts = { root: process.cwd(), json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
  }
  return opts;
}

function readText(filePath) {
  try { return fs.readFileSync(filePath, 'utf8'); } catch { return null; }
}

function sha256File(filePath) {
  try { return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex'); } catch { return null; }
}

function findOffendingLines(text, re) {
  if (!text || !re.test(text)) return [];
  return text
    .split(/\r?\n/)
    .map((line, idx) => ({ line, num: idx + 1 }))
    .filter(({ line }) => re.test(line) && !ALLOW_MENTION_RE.test(line));
}

function detectDeveloperCount(root, pkg) {
  const pkgContributors = Array.isArray(pkg?.contributors)
    ? pkg.contributors.filter(item => item && (typeof item === 'string' ? item.trim() : (item.name || item.email || item.url)))
    : [];
  const humanSet = new Set();
  for (const entry of pkgContributors) {
    const label = typeof entry === 'string' ? entry.trim() : String(entry.email || entry.name || entry.url).trim();
    if (label && !BOT_AUTHOR_RE.test(label)) humanSet.add(label.toLowerCase());
  }
  if (humanSet.size >= 2) {
    return { count: humanSet.size, source: 'package.json#contributors' };
  }
  try {
    const out = execFileSync('git', ['shortlog', '-sn', '--all'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    });
    for (const rawLine of out.split(/\r?\n/)) {
      const name = rawLine.replace(/^\s*\d+\s+/, '').trim();
      if (name && !BOT_AUTHOR_RE.test(name)) humanSet.add(name.toLowerCase());
    }
    if (humanSet.size >= 2) {
      return { count: humanSet.size, source: 'git shortlog' };
    }
  } catch {
    // 非 Git 仓或无提交历史时仅依据 package.json#contributors 判定
  }
  return { count: humanSet.size, source: pkgContributors.length ? 'package.json#contributors' : 'none' };
}

export function runReleaseSurfaceAudit(root) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const pkgPath = path.join(root, 'package.json');
  const pkgRaw = readText(pkgPath);
  let pkg = null;
  if (pkgRaw) {
    try { pkg = JSON.parse(pkgRaw); } catch {}
  }

  // 1. R1 Dual-track LICENSE + subpackage SHA-256 parity + package.json#license
  const licPath = path.join(root, 'LICENSE');
  const licRaw = readText(licPath);
  if (!licRaw) {
    add('r1-license', 'R1 双轨协议与子包 LICENSE 一致性', false, 'error', '仓库根目录缺少 LICENSE');
  } else {
    const hasV2 = /Community License v2\.0/i.test(licRaw) || /PolyForm Perimeter/i.test(licRaw);
    const hasLegacyLic = /PolyForm\s+Noncommercial/i.test(licRaw);
    const rootHash = sha256File(licPath);
    const subMismatches = [];
    let subCount = 0;
    for (const parent of ['packages', 'plugins']) {
      const pDir = path.join(root, parent);
      if (!fs.existsSync(pDir) || !fs.statSync(pDir).isDirectory()) continue;
      for (const e of fs.readdirSync(pDir, { withFileTypes: true })) {
        if (!e.isDirectory()) continue;
        const subLic = path.join(pDir, e.name, 'LICENSE');
        if (!fs.existsSync(subLic)) continue;
        subCount += 1;
        if (sha256File(subLic) !== rootHash) subMismatches.push(`${parent}/${e.name}/LICENSE`);
      }
    }
    const pkgLicOk = !pkg || pkg.license === 'SEE LICENSE IN LICENSE';
    const issues = [];
    if (!hasV2) issues.push('未检出 Community License v2.0 / PolyForm Perimeter 基准');
    if (hasLegacyLic) issues.push('仍含旧 PolyForm Noncommercial 条款');
    if (subMismatches.length) issues.push(`子包 LICENSE 哈希不一致: ${subMismatches.join(', ')}`);
    if (!pkgLicOk) issues.push(`package.json#license=${pkg?.license || '空'} (应为 SEE LICENSE IN LICENSE)`);
    add(
      'r1-license',
      'R1 双轨协议与子包 LICENSE 一致性',
      issues.length === 0,
      'error',
      issues.length ? issues.join('；') : `Community License v2.0 合规 · package.json#license 正确 · 已核验 ${subCount} 个子包 LICENSE`
    );
  }

  // 2. R2 / R5 Three READMEs, Author Website vs Project Website separation & author spelling
  const readmeTargets = ['README.md', '.github/README.md', '.github/README.zh-CN.md'];
  const presentReadmes = readmeTargets.filter(rel => fs.existsSync(path.join(root, rel)));
  const missingReadmes = readmeTargets.filter(rel => !fs.existsSync(path.join(root, rel)));
  const readmeIssues = [];
  for (const rel of presentReadmes) {
    const raw = readText(path.join(root, rel)) || '';
    const head35 = raw.split(/\r?\n/).slice(0, 35).join('\n');
    if (!head35.includes(AUTHOR_WEBSITE) && !head35.includes('scale-os.hongmaple.top')) {
      readmeIssues.push(`${rel} 顶部未含作者官网 (${AUTHOR_WEBSITE})`);
    }
    const hasProjectLabel = /项目官网|Project Website|官网|Website/i.test(head35);
    if (!hasProjectLabel) {
      readmeIssues.push(`${rel} 顶部缺少项目官网标注`);
    }
    const badAuthor = findOffendingLines(raw, BAD_AUTHOR_RE);
    if (badAuthor.length) {
      readmeIssues.push(`${rel}:${badAuthor[0].num} 存在作者名错拼`);
    }
  }
  const r2Ok = missingReadmes.length === 0 && readmeIssues.length === 0;
  add(
    'r2-readme-family',
    'R2/R5 三份 README、双官网分列与作者署名',
    r2Ok,
    missingReadmes.length === 3 ? 'error' : (readmeIssues.length ? 'error' : 'warn'),
    r2Ok
      ? `3 份 README 齐全，顶部作者官网/项目官网分列且无错拼`
      : [...(missingReadmes.length ? [`缺少: ${missingReadmes.join(', ')}`] : []), ...readmeIssues].join('；')
  );

  // 3. R4 Legacy naming / terms scan
  const scanRelFiles = ['README.md', 'README.zh-CN.md', '.github/README.md', '.github/README.zh-CN.md', 'docs/index.html', 'docs/site.js', 'site/index.html', 'site/site.js'];
  const legacyHits = [];
  for (const rel of scanRelFiles) {
    const txt = readText(path.join(root, rel));
    const hits = findOffendingLines(txt, LEGACY_TERMS_RE);
    if (hits.length) legacyHits.push(`${rel}:${hits[0].num}`);
  }
  add(
    'r4-community-naming',
    'R4 社区命名与旧条款关键词清零',
    legacyHits.length === 0,
    'error',
    legacyHits.length ? `残留旧命名/旧条款：${legacyHits.join(', ')}` : '核心 README 与官网零旧命名/旧条款残留'
  );

  // 4. R6 / R9 ROADMAP.md, CHANGELOG.md & 3-way version sync
  const hasRoadmap = fs.existsSync(path.join(root, 'ROADMAP.md'));
  const clRaw = readText(path.join(root, 'CHANGELOG.md'));
  const releasesJsRel = fs.existsSync(path.join(root, 'site', 'releases.js')) ? 'site/releases.js' : 'docs/releases.js';
  const releasesJs = readText(path.join(root, releasesJsRel));
  let verSrc = 'package.json';
  const pkgVer = (() => {
    if (pkg?.version) return String(pkg.version).trim();
    const candidates = ['plugin.json', 'packages/agent-skills/plugin.json'];
    const pkgsDir = path.join(root, 'packages');
    if (fs.existsSync(pkgsDir) && fs.statSync(pkgsDir).isDirectory()) {
      for (const e of fs.readdirSync(pkgsDir, { withFileTypes: true })) {
        if (e.isDirectory()) candidates.push(`packages/${e.name}/plugin.json`);
      }
    }
    for (const rel of [...new Set(candidates)]) {
      const pluginRaw = readText(path.join(root, rel));
      if (!pluginRaw) continue;
      try {
        const pJson = JSON.parse(pluginRaw);
        if (pJson?.version) {
          verSrc = rel;
          return String(pJson.version).trim();
        }
      } catch {}
    }
    return '';
  })();
  const clVerMatch = clRaw ? /^##\s+\[?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\s|$)/m.exec(clRaw) : null;
  const clVer = clVerMatch ? clVerMatch[1] : '';
  const relJsMatch = releasesJs ? /\bcurrent\s*:\s*['"]v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)['"]/.exec(releasesJs) : null;
  const relJsVer = relJsMatch ? relJsMatch[1] : '';

  const verIssues = [];
  if (!hasRoadmap) verIssues.push('缺少 ROADMAP.md');
  if (!clRaw) verIssues.push('缺少 CHANGELOG.md');
  if (pkgVer && clVer && pkgVer !== clVer) verIssues.push(`${verSrc} (v${pkgVer}) !== CHANGELOG.md (v${clVer})`);
  if (pkgVer && relJsVer && pkgVer !== relJsVer) verIssues.push(`${verSrc} (v${pkgVer}) !== ${releasesJsRel}#current (v${relJsVer})`);
  add(
    'r6-r9-version-sync',
    'R6/R9 路线图/日志完备与版本三方一致',
    verIssues.length === 0,
    'error',
    verIssues.length
      ? verIssues.join('；')
      : `ROADMAP.md & CHANGELOG.md 齐全 · 版本一致 v${pkgVer || clVer || 'N/A'}${relJsVer ? ` (含 ${releasesJsRel})` : ''}`
  );

  // 5. R3 / R5 / R10 Static website checks (site/index.html or docs/index.html)
  const siteDirRel = fs.existsSync(path.join(root, 'site', 'index.html')) ? 'site' : 'docs';
  const siteHtmlPath = path.join(root, siteDirRel, 'index.html');
  const siteHtml = readText(siteHtmlPath);
  const siteJs = readText(path.join(root, siteDirRel, 'site.js')) || '';
  if (siteHtml) {
    const idCounts = new Map();
    for (const m of siteHtml.matchAll(/\bid="([^"]+)"/g)) {
      idCounts.set(m[1], (idCounts.get(m[1]) || 0) + 1);
    }
    const dupIds = [...idCounts.entries()].filter(([, n]) => n > 1).map(([id]) => id);
    const lazyQr = /<img\b[^>]*?(?:wechat|wxPay|zfb|qr|赞赏|公众号)[^>]*?loading=["']lazy["']|<img\b[^>]*?loading=["']lazy["'][^>]*?(?:wechat|wxPay|zfb|qr|赞赏|公众号)/i.test(siteHtml);
    const expectedAnchors = ['learn', 'roadmap', 'changelog', 'faq', 'guestbook', 'community'];
    const missingAnchors = expectedAnchors.filter(a => !new RegExp(`id=["']${a}["']|href=["']#${a}["']`, 'i').test(siteHtml));
    const hasId = (id) => new RegExp(`id=["']${id}["']`).test(siteHtml);
    // Vercount 站点至少渲染站点访问 + 独立访客；本页浏览（page_pv）按产品可选，放了就必须能被门禁校验
    const vercountIds = ['vercount_value_site_pv', 'vercount_value_site_uv'];
    const optionalVercountIds = ['vercount_value_page_pv'];
    const fullHudIds = ['hud-telemetry-pv', 'hud-telemetry-uv', 'hud-telemetry-online'];
    const firstPartyTelemetry = siteJs.includes('stats.hongmaple.top') &&
      siteJs.includes('/api/hit') && siteJs.includes('/api/ping') && siteJs.includes('?site=');
    const legacyVercount = siteJs.includes('events.vercount.one/js') && siteJs.includes('cn.vercount.one/js');
    const hasFullHud = fullHudIds.every(hasId);
    const hasOnlineId = hasId('hud-telemetry-online');
    const hasVercountIds = vercountIds.every(hasId);
    // 支持三种统计形态：① 纯第一方四格 HUD；② 纯 Vercount 浏览读数；③ 混合（Vercount 浏览 + Worker 在线，今日可取自 Worker 的 todayUv）
    const hybridTelemetry = firstPartyTelemetry && legacyVercount && hasOnlineId && hasVercountIds && !hasId('hud-telemetry-pv') && !hasId('hud-telemetry-uv');
    const optionalVercountPresent = optionalVercountIds.filter(hasId);
    const requiredTelemetryIds = hybridTelemetry
      ? ['hud-telemetry-online', ...vercountIds, ...optionalVercountPresent]
      : (firstPartyTelemetry && hasFullHud)
        ? fullHudIds
        : legacyVercount
          ? [...vercountIds, ...optionalVercountPresent]
          : ['hud-telemetry-online'];
    const missingIds = ['sitePulse', ...requiredTelemetryIds, 'docViewer']
      .filter(id => !hasId(id));
    const missingContracts = [];
    if (!/name=["']gbTarget["']/.test(siteHtml)) missingContracts.push('缺少留言板平台选择器 (name="gbTarget")');
    const telemetryContractOk = firstPartyTelemetry && hasOnlineId && (hybridTelemetry || hasFullHud)
      ? true
      : legacyVercount && hasVercountIds;
    if (!telemetryContractOk) {
      missingContracts.push('site.js 缺少访问统计契约（第一方 Worker: stats.hongmaple.top + /api/hit + /api/ping + ?site= 且 HTML 含 hud-telemetry-online；Vercount 主备双端点且 HTML 含 vercount_value_site_pv/site_uv（page_pv 可选）；或两者混合）');
    }
    if (!siteJs.includes('/search/issues') || !siteJs.includes('gitee.com/api/v5/repos/')) {
      missingContracts.push('site.js 缺少 GitHub Search 回退或 Gitee Issues 聚合端点');
    }
    if (!fs.existsSync(path.join(root, siteDirRel, 'docs-manifest.js'))) {
      missingContracts.push(`缺少预渲染文档清单 ${siteDirRel}/docs-manifest.js`);
    }
    const siteIssues = [];
    if (dupIds.length) siteIssues.push(`重复 DOM id: ${dupIds.slice(0, 5).join(', ')}`);
    if (lazyQr) siteIssues.push('二维码 <img> 不得使用 loading="lazy"');
    if (missingAnchors.length) siteIssues.push(`缺少关键锚点: ${missingAnchors.map(a => `#${a}`).join(', ')}`);
    if (missingIds.length) siteIssues.push(`缺少 R10 核心元素 id: ${missingIds.map(id => `#${id}`).join(', ')}`);
    siteIssues.push(...missingContracts);
    add(
      'r3-r10-docs-site',
      'R3/R5/R10 官网 DOM 契约、统计、留言板与站内阅读器',
      siteIssues.length === 0,
      dupIds.length || lazyQr || missingIds.length || missingContracts.length ? 'error' : 'warn',
      siteIssues.length ? siteIssues.join('；') : `${siteDirRel}/index.html 无重复 id、二维码未懒加载、6 锚点与访问统计/留言板/阅读器齐全`
    );
  } else {
    add('r3-r10-docs-site', 'R3/R5/R10 官网 DOM 契约、统计、留言板与站内阅读器', true, 'info', '无 site/index.html 或 docs/index.html（跳过）');
  }

  // 6. Temporary screenshot / seed residue inside docs/ and site/
  const docsResidue = [];
  for (const dirRel of ['docs', 'site']) {
    const dPath = path.join(root, dirRel);
    if (fs.existsSync(dPath) && fs.statSync(dPath).isDirectory()) {
      for (const e of fs.readdirSync(dPath, { withFileTypes: true })) {
        if (e.isFile() && /^(_tmp|_verify|_debug|shot-|screenshot-)/i.test(e.name)) {
          docsResidue.push(`${dirRel}/${e.name}`);
        }
      }
    }
  }
  add(
    'docs-residue',
    '发布目录 site/ 与 docs/ 临时文件零残留',
    docsResidue.length === 0,
    'error',
    docsResidue.length ? `存在临时文件残留: ${docsResidue.join(', ')}` : 'site/ 与 docs/ 无临时截图或调试文件残留'
  );

  // 7. R12 CI-First release guard & dual-host deploy / setup-secrets scripts
  const relScriptPath = path.join(root, 'scripts', 'release.mjs');
  const relScriptRaw = readText(relScriptPath);
  const setupSecretsPath = path.join(root, 'scripts', 'setup-secrets.mjs');
  const setupSecretsRaw = readText(setupSecretsPath);
  if (relScriptRaw !== null || setupSecretsRaw !== null) {
    const r12Issues = [];
    if (relScriptRaw !== null) {
      if (!/\bwaitCi\b/.test(relScriptRaw)) r12Issues.push('scripts/release.mjs 缺少 waitCi 默认等待 CI 防线');
      if (!/\bverifyGithubReleaseAssets\b/.test(relScriptRaw) || !/SHA256SUMS\.txt/.test(relScriptRaw)) {
        r12Issues.push('scripts/release.mjs 缺少 verifyGithubReleaseAssets / SHA256SUMS.txt 核验');
      }
      if (!fs.existsSync(path.join(root, 'release.ps1'))) r12Issues.push('缺少配套 release.ps1');
      if (!fs.existsSync(path.join(root, 'scripts', 'release.test.mjs'))) r12Issues.push('缺少配套 scripts/release.test.mjs');
    }
    for (const rel of ['scripts/deploy-site.mjs', 'deploy-site.ps1', 'scripts/release-both.cmd', '.github/workflows/deploy-cloudflare-pages.yml']) {
      if (!fs.existsSync(path.join(root, rel))) r12Issues.push(`缺少双部署契约文件: ${rel}`);
    }
    const deploySiteRaw = readText(path.join(root, 'scripts', 'deploy-site.mjs'));
    if (deploySiteRaw !== null) {
      for (const needle of ['--target', '--dry-run', '--domain', '--pages-domain', 'CNAME', 'cf', 'wrangler@4.160.0', 'subdomain', 'verifyHttps200']) {
        if (!deploySiteRaw.includes(needle)) r12Issues.push(`scripts/deploy-site.mjs 缺少双部署契约: ${needle}`);
      }
    }
    const cfWorkflowRaw = readText(path.join(root, '.github', 'workflows', 'deploy-cloudflare-pages.yml'));
    if (cfWorkflowRaw !== null) {
      if (!/wrangler-action@v[34]\b/.test(cfWorkflowRaw)) r12Issues.push('Cloudflare 工作流缺少 wrangler-action@v3/v4');
      if (!/pages deploy/.test(cfWorkflowRaw)) r12Issues.push('Cloudflare 工作流缺少 pages deploy 步骤');
      if (!cfWorkflowRaw.includes('exit 1')) r12Issues.push('Cloudflare 工作流缺少 Secrets 缺失时的失败退出');
      if (/\bpages\s+domain\s+add\b/.test(cfWorkflowRaw)) r12Issues.push('Cloudflare 工作流禁止调用不存在的 wrangler pages domain add');
      if (!/\/pages\/projects\/[^/\s]+\/domains/.test(cfWorkflowRaw)) r12Issues.push('Cloudflare 工作流缺少幂等自定义域名 REST API 绑定');
    }
    if (setupSecretsRaw !== null) {
      if (!/--dry-run/.test(setupSecretsRaw)) r12Issues.push('scripts/setup-secrets.mjs 缺少 --dry-run 预演支持');
      if (!/--prompt/.test(setupSecretsRaw)) r12Issues.push('scripts/setup-secrets.mjs 缺少 --prompt 强制交互覆盖开关');
      if (!/CLOUDFLARE_API_TOKEN/.test(setupSecretsRaw) || !/CLOUDFLARE_ACCOUNT_ID/.test(setupSecretsRaw)) {
        r12Issues.push('scripts/setup-secrets.mjs 缺少 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID 加密写入');
      }
    }
    add(
      'r12-release-guard',
      'R12 CI-First 发版防线、SHA256SUMS 核验与发版单测',
      r12Issues.length === 0,
      'error',
      r12Issues.length ? r12Issues.join('；') : '已配备 CI-First release.mjs、SHA256SUMS 核验、release.ps1、release.test.mjs 与 setup-secrets'
    );
  } else {
    add('r12-release-guard', 'R12 CI-First 发版防线、SHA256SUMS 核验与发版单测', true, 'info', '无 scripts/release.mjs（跳过）');
  }

  // 8. R11 Subpackage built dist zero local-path leak check (when packages/*/dist exists)
  const pkgsRoot = path.join(root, 'packages');
  const distPathLeaks = [];
  const LOCAL_MACHINE_RE = /[A-Za-z]:[\\/](?:project|Users|Program Files)\b/i;
  const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.json', '.md', '.txt', '.yml', '.yaml']);
  let scannedDistPkgs = 0;
  function walkDist(dir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules') continue;
        walkDist(full);
      } else if (e.isFile() && !/\.local\.[^./\\]+$/i.test(e.name) && SCAN_EXTS.has(path.extname(e.name).toLowerCase())) {
        const txt = readText(full);
        if (txt && LOCAL_MACHINE_RE.test(txt)) {
          distPathLeaks.push(path.relative(root, full).replace(/\\/g, '/'));
        }
      }
    }
  }
  if (fs.existsSync(pkgsRoot) && fs.statSync(pkgsRoot).isDirectory()) {
    for (const e of fs.readdirSync(pkgsRoot, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const d = path.join(pkgsRoot, e.name, 'dist');
      if (fs.existsSync(d) && fs.statSync(d).isDirectory()) {
        scannedDistPkgs += 1;
        walkDist(d);
      }
    }
  }
  add(
    'r11-subpackage-hygiene',
    'R11 子包产物零本机路径泄漏核查',
    distPathLeaks.length === 0,
    'error',
    distPathLeaks.length
      ? `子包 dist/ 存在硬编码本机路径: ${distPathLeaks.slice(0, 5).join(', ')}`
      : (scannedDistPkgs ? `已扫描 ${scannedDistPkgs} 个子包 dist/，0 处本机路径泄漏` : '无 packages/*/dist 构建目录（跳过）')
  );

  // 9. R5 Multi-developer contributors showcase check
  const devInfo = detectDeveloperCount(root, pkg);
  if (devInfo.count < 2) {
    add(
      'r5-contributors',
      'R5 多开发者贡献者展示（列表 / 头像 / 仓库地址）',
      true,
      'info',
      '单人维护项目，无需强制多贡献者列表'
    );
  } else {
    const contribIssues = [];
    for (const rel of presentReadmes) {
      const raw = readText(path.join(root, rel)) || '';
      const hasSection = /contributors|贡献者/i.test(raw);
      const hasAvatar = /(<img\b[^>]*src=["'][^"']*(?:avatars\.githubusercontent\.com|github\.com\/[^/"']+\.png|contrib\.rocks)[^"']*["']|!\[[^\]]*\]\([^)]*(?:avatars\.githubusercontent\.com|github\.com\/[^/)]+\.png|contrib\.rocks)[^)]*\))/i.test(raw);
      const hasProfileUrl = /https?:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?(?=["')\s/]|$)/i.test(raw);
      const missing = [];
      if (!hasSection) missing.push('贡献者区块标题');
      if (!hasAvatar) missing.push('贡献者头像');
      if (!hasProfileUrl) missing.push('作者仓库/主页地址');
      if (missing.length) contribIssues.push(`${rel} 缺少: ${missing.join('、')}`);
    }
    if (presentReadmes.length === 0) contribIssues.push('未找到 README 文件');
    add(
      'r5-contributors',
      'R5 多开发者贡献者展示（列表 / 头像 / 仓库地址）',
      contribIssues.length === 0,
      'error',
      contribIssues.length
        ? `检测到 ${devInfo.count} 位开发者（${devInfo.source}），${contribIssues.join('；')}`
        : `检测到 ${devInfo.count} 位开发者（${devInfo.source}），README 已包含贡献者区块、头像与作者仓库地址`
    );
  }

  // 10. R13 Partner rail layering (sticky + solid bg), non-sticky notice bar, author-site first slide (conditional)
  const partnerIssues = [];
  let railEnabled = false;
  if (siteHtml) {
    const collectCss = () => {
      let css = '';
      for (const m of siteHtml.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css += `\n${m[1]}`;
      const walk = (dir) => {
        if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return;
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          if (e.isDirectory()) { if (e.name !== 'node_modules') walk(path.join(dir, e.name)); }
          else if (e.name.toLowerCase().endsWith('.css')) css += `\n${readText(path.join(dir, e.name)) || ''}`;
        }
      };
      walk(path.join(root, siteDirRel));
      return css;
    };
    const siteCss = collectCss();
    railEnabled = /id=["']partner-rail["']/.test(siteHtml) || /\.partner-rail\b/.test(siteCss);
    if (railEnabled) {
      const findRule = (selector) => {
        const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const m = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(siteCss);
        return m ? m[1] : null;
      };
      const railRule = findRule('.partner-rail');
      if (!railRule) {
        partnerIssues.push('缺少 .partner-rail 样式规则');
      } else {
        if (!/position\s*:\s*sticky/.test(railRule)) partnerIssues.push('伙伴轮播未置顶固定（.partner-rail 缺 position:sticky）');
        if (!/top\s*:\s*var\(--header-h\)/.test(railRule)) partnerIssues.push('伙伴轮播未跟随页头高度（.partner-rail 缺 top:var(--header-h)）');
        const bgMatch = /background-color\s*:\s*([^;]+)/.exec(railRule);
        const bgVal = bgMatch ? bgMatch[1].trim() : '';
        if (!bgVal) {
          partnerIssues.push('伙伴轮播缺实色底色（.partner-rail 缺 background-color:var(--bg)）');
        } else if (/^(transparent|none)$/i.test(bgVal) || /rgba\(\s*[^)]*,\s*0(?:\.0+)?\s*\)/i.test(bgVal)) {
          partnerIssues.push(`伙伴轮播底色透明（${bgVal}），正文滚动时会透出`);
        }
      }
      const noticeRule = findRule('.notice-bar');
      if (noticeRule) {
        if (/position\s*:\s*sticky/.test(noticeRule)) partnerIssues.push('公告条仍为 sticky（置顶位只属于伙伴轮播，公告条应为 position:relative）');
        if (!/position\s*:\s*relative/.test(noticeRule)) partnerIssues.push('公告条缺 position:relative（应随页面滚走）');
      }
      const prSlideRule = findRule('.pr-slide');
      if (prSlideRule && /position\s*:\s*absolute/.test(prSlideRule) && /opacity\s*:\s*0(?:\b|\s*;)/.test(prSlideRule) && !/visibility\s*:\s*hidden/.test(prSlideRule)) {
        partnerIssues.push('.pr-slide 绝对定位非激活帧仅靠 opacity:0 隐藏，缺 visibility:hidden（窄屏会多帧叠压）');
      }
      const railIdx = siteHtml.search(/id=["']partner-rail["']/);
      const railHtml = railIdx >= 0 ? siteHtml.slice(railIdx) : '';
      const slideMatch = /<a\b[^>]*>/i.exec(railHtml);
      if (!slideMatch) {
        partnerIssues.push('伙伴轮播内未找到轮播帧 <a>');
      } else {
        const tag = slideMatch[0];
        const hrefMatch = /href=["']([^"']+)["']/i.exec(tag);
        const href = hrefMatch ? hrefMatch[1] : '';
        if (!href.includes('scale-os.hongmaple.top')) {
          partnerIssues.push(`伙伴轮播第一帧不是作者官网（实际 href=${href || '空'}），作者官网必须固定排在第一位`);
        }
        if (!/target=["']_blank["']/i.test(tag)) {
          partnerIssues.push('伙伴轮播第一帧（作者官网）缺 target="_blank"');
        }
      }
      const sponsorsCandidates = ['data/sponsors.js', 'docs/sponsors.js', 'site/sponsors.js'];
      const sponsorsRel = sponsorsCandidates.find(rel => fs.existsSync(path.join(root, rel)));
      if (sponsorsRel) {
        const sponsorsRaw = readText(path.join(root, sponsorsRel)) || '';
        if (!sponsorsRaw.includes('scale-os.hongmaple.top')) {
          partnerIssues.push(`${sponsorsRel} 缺少作者官网条目 (https://scale-os.hongmaple.top/)`);
        }
        // 找到包含作者条目的对象块（id: 'author-site' 或 kind: 'author'），要求 sponsored:false 且无联盟参数
        const markerMatch = /(?:id\s*:\s*['"]author-site['"]|kind\s*:\s*['"]author['"])/.exec(sponsorsRaw);
        if (!markerMatch) {
          partnerIssues.push(`${sponsorsRel} 缺少作者官网条目（id:'author-site' / kind:'author'）`);
        } else {
          let depth = 0;
          let start = -1;
          for (let i = markerMatch.index; i >= 0; i--) {
            if (sponsorsRaw[i] === '}') depth++;
            else if (sponsorsRaw[i] === '{') { if (depth === 0) { start = i; break; } depth--; }
          }
          let block = '';
          if (start >= 0) {
            let d = 0;
            for (let j = start; j < sponsorsRaw.length; j++) {
              if (sponsorsRaw[j] === '{') d++;
              else if (sponsorsRaw[j] === '}') { d--; if (d === 0) { block = sponsorsRaw.slice(start, j + 1); break; } }
            }
          }
          if (!block) {
            partnerIssues.push(`${sponsorsRel} 作者条目无法解析为对象`);
          } else {
            if (!/sponsored\s*:\s*false/.test(block)) partnerIssues.push(`${sponsorsRel} 作者官网条目必须标记 sponsored:false`);
            if (/ref=|utm_/i.test(block)) partnerIssues.push(`${sponsorsRel} 作者官网条目不得带 ref/utm 联盟参数`);
          }
        }
      }
      // 锚点滚动避让：存在 scrollTo 时不得写死页头偏移魔法数字
      // 站点脚本同时覆盖 site.js 与 js/app.js（不少零构建站把路由 / 轮播写在后者）
      const appJs = readText(path.join(root, siteDirRel, 'js', 'app.js')) || '';
      const siteScript = `${siteJs}\n${appJs}`;
      if (/scrollTo\s*\(/.test(siteScript) && /-\s*(?:70|80)\b/.test(siteScript) && !/stickyTopOffset|offsetHeight/.test(siteScript)) {
        partnerIssues.push('锚点滚动写死了页头偏移（应使用 stickyTopOffset() / offsetHeight 动态避让）');
      }
      // prefers-reduced-motion 降级：不得把整条轮播停住，须加 is-instant 关过渡后继续按时切换
      if (/prefers-reduced-motion/i.test(siteScript)) {
        if (!siteScript.includes('is-instant') && !siteCss.includes('is-instant')) {
          partnerIssues.push('伙伴轮播缺 is-instant：prefers-reduced-motion 下应只关过渡并继续按时轮播，而不是停住');
        }
        if (/if\s*\(\s*(?:reduce|reduced)\s*\)\s*\{[^}]*return\s*;/.test(siteScript)) {
          partnerIssues.push('prefers-reduced-motion 下轮播被整条停住（应加 is-instant 后继续按时切换）');
        }
      }
      if (siteScript.includes('RAIL_INTERVAL_MS') && !/RAIL_INTERVAL_MS\s*=\s*4500\b/.test(siteScript)) {
        partnerIssues.push('伙伴轮播间隔应为 4.5 秒（RAIL_INTERVAL_MS = 4500）');
      }
      // 静态资源缓存戳：本地脚本 / 样式引用必须带 ?v=，否则会被 CDN 长缓存命中旧版本
      const bareLocalScript = /<script\b[^>]*\bsrc=["']((?:js|data)\/[^"'?]+)["']/i.exec(siteHtml);
      if (bareLocalScript) {
        partnerIssues.push(`静态资源缺 ?v= 缓存戳（${bareLocalScript[1]}），改版后用户会继续跑旧脚本`);
      }
    }
  }
  add(
    'r13-partner-rail',
    'R13 伙伴轮播层序（sticky + 实色底）、公告条不置顶与作者官网首位',
    partnerIssues.length === 0,
    partnerIssues.length ? 'error' : 'info',
    !railEnabled
      ? '未启用伙伴轮播 / 公告条（跳过）'
      : (partnerIssues.length ? partnerIssues.join('；') : '伙伴轮播置顶固定且实色底、公告条不置顶、首帧为作者官网（新窗口）且数据源作者条目 sponsored:false')
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { root, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-surface-neg-'));
  try {
    fs.mkdirSync(path.join(sandbox, '.github'), { recursive: true });
    fs.mkdirSync(path.join(sandbox, 'packages', 'sub'), { recursive: true });
    fs.mkdirSync(path.join(sandbox, 'docs'), { recursive: true });
    fs.mkdirSync(path.join(sandbox, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(sandbox, 'scripts', 'release.mjs'), 'console.log("blind npm publish");\n', 'utf8');

    fs.writeFileSync(path.join(sandbox, 'package.json'), JSON.stringify({
      name: 'demo',
      version: '2.0.0',
      license: 'MIT',
      contributors: [
        { name: 'alice', url: 'https://github.com/alice' },
        { name: 'bob', url: 'https://github.com/bob' },
      ],
    }), 'utf8');
    fs.writeFileSync(path.join(sandbox, 'LICENSE'), 'PolyForm Noncommercial 1.0.0\n', 'utf8');
    fs.writeFileSync(path.join(sandbox, 'packages', 'sub', 'LICENSE'), 'Different License\n', 'utf8');
    const badAuthor = 'huang' + 'maple'; // typo fixture for negative test
    fs.writeFileSync(path.join(sandbox, 'README.md'), `# Demo\nAuthor: ${badAuthor}\n## License & Support\n`, 'utf8');
    fs.writeFileSync(path.join(sandbox, '.github', 'README.md'), '# Demo\n', 'utf8');
    fs.writeFileSync(path.join(sandbox, '.github', 'README.zh-CN.md'), '# Demo\n', 'utf8');
    fs.writeFileSync(path.join(sandbox, 'CHANGELOG.md'), '# Changelog\n\n## 1.0.0 - 2026-01-01\n', 'utf8');
    fs.writeFileSync(path.join(sandbox, 'docs', 'releases.js'), 'export const RELEASES = { current: "1.5.0" };\n', 'utf8');
    fs.writeFileSync(
      path.join(sandbox, 'docs', 'index.html'),
      [
        '<div id="dup"></div><div id="dup"></div><img src="assets/wechat-mp.png" loading="lazy">',
        '<div id="partner-rail"><a class="pr-slide is-active" href="https://example.com/sponsor" target="_self">Sponsor</a></div>',
        '<div class="notice-bar"></div>',
        '<style>.partner-rail{position:relative;top:var(--header-h);z-index:70}.notice-bar{position:sticky;top:0}</style>',
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(path.join(sandbox, 'docs', '_tmp_preview.png'), 'x', 'utf8');

    const rep = runReleaseSurfaceAudit(sandbox);
    const mustFail = [
      'r1-license',
      'r2-readme-family',
      'r4-community-naming',
      'r6-r9-version-sync',
      'r3-r10-docs-site',
      'docs-residue',
      'r12-release-guard',
      'r5-contributors',
      'r13-partner-rail'
    ];
    const missed = mustFail.filter(id => {
      const item = rep.checks.find(c => c.id === id);
      return !item || item.ok !== false;
    });
    // 正向复核：补齐贡献者区块、头像与作者仓库地址后 r5-contributors 必须通过
    const validContribReadme = [
      '# Demo',
      '## 贡献者 / Contributors',
      '<a href="https://github.com/alice"><img src="https://github.com/alice.png?size=96" width="64" height="64" alt="alice" /></a>',
      '<a href="https://github.com/bob"><img src="https://github.com/bob.png?size=96" width="64" height="64" alt="bob" /></a>',
    ].join('\n');
    fs.writeFileSync(path.join(sandbox, 'README.md'), validContribReadme, 'utf8');
    fs.writeFileSync(path.join(sandbox, '.github', 'README.md'), validContribReadme, 'utf8');
    fs.writeFileSync(path.join(sandbox, '.github', 'README.zh-CN.md'), validContribReadme, 'utf8');
    // 正向复核：按 R13 修正轮播（sticky + 实色底 + 首帧作者官网 + 公告条 relative + 数据源作者条目）后 r13-partner-rail 必须通过
    fs.writeFileSync(
      path.join(sandbox, 'docs', 'index.html'),
      [
        '<div id="dup"></div><div id="dup"></div><img src="assets/wechat-mp.png" loading="lazy">',
        '<div id="partner-rail"><a class="pr-slide is-active" href="https://scale-os.hongmaple.top/" target="_blank" rel="noopener noreferrer" data-rail-author>Author</a></div>',
        '<div class="notice-bar"></div>',
        '<style>.partner-rail{position:sticky;top:var(--header-h);z-index:70;background-color:var(--bg)}.notice-bar{position:relative;z-index:45}</style>',
      ].join('\n'),
      'utf8'
    );
    fs.mkdirSync(path.join(sandbox, 'data'), { recursive: true });
    fs.writeFileSync(
      path.join(sandbox, 'data', 'sponsors.js'),
      "export const SPONSORS = [{ id: 'author-site', kind: 'author', slot: 0, url: 'https://scale-os.hongmaple.top/', sponsored: false }];\n",
      'utf8'
    );
    const posRep = runReleaseSurfaceAudit(sandbox);
    const posContribOk = posRep.checks.find(c => c.id === 'r5-contributors')?.ok === true;
    const posRailOk = posRep.checks.find(c => c.id === 'r13-partner-rail')?.ok === true;
    if (!posContribOk) missed.push('r5-contributors(positive)');
    if (!posRailOk) missed.push('r13-partner-rail(positive)');
    // 负向：prefers-reduced-motion 下把整条轮播停住（if (reduce) … return）必须被拦截
    fs.mkdirSync(path.join(sandbox, 'docs', 'js'), { recursive: true });
    fs.writeFileSync(
      path.join(sandbox, 'docs', 'js', 'app.js'),
      "const mq = matchMedia('(prefers-reduced-motion: reduce)');\nif (reduce) { paint(0); return; }\nsetInterval(tick, RAIL_INTERVAL_MS);\n",
      'utf8'
    );
    const reduceRep = runReleaseSurfaceAudit(sandbox);
    const reduceBlocked = reduceRep.checks.find(c => c.id === 'r13-partner-rail')?.ok === false;
    if (!reduceBlocked) missed.push('r13-partner-rail(reduce-freeze)');
    // 负向：静态脚本引用缺 ?v= 缓存戳必须被拦截
    fs.writeFileSync(
      path.join(sandbox, 'docs', 'js', 'app.js'),
      "const RAIL_INTERVAL_MS = 4500;\nconst mq = matchMedia('(prefers-reduced-motion: reduce)');\nrail.classList.toggle('is-instant', mq.matches);\nsetInterval(tick, RAIL_INTERVAL_MS);\n",
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'docs', 'index.html'),
      [
        '<div id="partner-rail"><a class="pr-slide is-active" href="https://scale-os.hongmaple.top/" target="_blank" rel="noopener noreferrer" data-rail-author>Author</a></div>',
        '<div class="notice-bar"></div>',
        '<style>.partner-rail{position:sticky;top:var(--header-h);z-index:70;background-color:var(--bg)}.notice-bar{position:relative;z-index:45}</style>',
        '<script src="js/app.js"></script>',
      ].join('\n'),
      'utf8'
    );
    const cacheRep = runReleaseSurfaceAudit(sandbox);
    const cacheBlocked = cacheRep.checks.find(c => c.id === 'r13-partner-rail')?.ok === false;
    if (!cacheBlocked) missed.push('r13-partner-rail(missing-version-stamp)');
    return {
      ok: !rep.ok && missed.length === 0,
      expectedFailures: mustFail,
      caughtFailures: rep.checks.filter(c => !c.ok).map(c => c.id),
      positiveContributorsPass: posContribOk,
      positivePartnerRailPass: posRailOk,
      reduceFreezeBlocked: reduceBlocked,
      missingVersionStampBlocked: cacheBlocked,
      missed
    };
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/release-surface-audit.mjs [--root <项目根目录>] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== release-surface-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? `PASS（${neg.expectedFailures.length} 类脏样本全部精准阻断）` : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) {
    const msg = `目录不存在: ${opts.root}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = runReleaseSurfaceAudit(opts.root);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== open-source-release-surface 只读合规审计 ===\n目标目录: ${report.root}\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
