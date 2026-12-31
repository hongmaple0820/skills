#!/usr/bin/env node
/**
 * maple-dev-playbook 只读项目巡检脚本 v2.2（零依赖 ESM，Node >= 18）
 * 检查项（14 项）：
 *   1. 核心文件与发布文档存在性
 *   2. 平台绑定记录一致性（可选通过 workspace-audit.local.json 或 --local-config 注入规则）
 *   3. 版本号同步（package.json 与 CHANGELOG.md 最新版本段）
 *   4. 根目录临时脚本、时间戳与备份残留扫描（_tmp_ / _verify_ / _probe_ / _diag / _cdp_ / vite*.timestamp / .vitest / .bak-）
 *   5. index.html 平台注入残留检查（data-page-node-id 必须为 0）
 *   6. public/downloads/ 单文件 25 MiB 上限核查
 *   7. LICENSE 与子包 packages/<pkg>/LICENSE 逐字节 SHA-256 一致性核查
 *   8. 常驻规则上下文预算估算（AGENTS.md / GEMINI.md，<= 1,500 tokens）
 *   9. 作者署名规范检查（禁写 huangmaple / 黄枫）
 *  10. Git 工作区干净度统计（只读）
 *  11. 构建/打包产物 NTFS 冒号分片与 0 字节 JS 分片扫描（防 Turbopack ADS 截断）
 *  12. 桌面打包目录符号链接零残留检查（防 NSIS/Tauri 跳过 symlink 丢原生依赖）
 *  13. 联邦快照链接卫生：*portal-fallback*.js 中作品/友链 URL 必须 https、禁止嵌套失效主机名、displayUrl 与 url 主机一致
 *  14. 联邦快照指标完整性：github.com 仓库必须带正数 githubStars（防空值/指标键别名漏配）
 *
 * 用法：
 *   node workspace-audit.mjs --root <项目根目录> [--local-config <local.json>] [--json]
 *   node workspace-audit.mjs --negative-test [--json]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CF_MAX_BYTES = 25 * 1024 * 1024;
const CONTEXT_BUDGET_MAX_TOKENS = 1500;
const RESIDUE_FILE_RE = [
  /^_tmp_/i,
  /^_verify_/i,
  /^_probe_/i,
  /^_diag/i,
  /^_cdp_/i,
  /^vite(?:st)?\.config\..*\.timestamp-.*\.m?js$/i,
  /\.bak-/i
];
const RESIDUE_DIR_NAMES = new Set(['.vitest']);
const BAD_AUTHOR_RE = /huangmaple|黄枫/i;

const BUNDLE_CHUNK_SCAN_REL_DIRS = [
  'bundled-server',
  path.join('src-tauri', 'bundled-server'),
  path.join('.next', 'server', 'chunks')
];
const BUNDLE_SYMLINK_SCAN_REL_DIRS = [
  'bundled-server',
  path.join('src-tauri', 'bundled-server')
];
const TURBOPACK_COLON_CHUNK_RE = /\[externals\]_node:[a-z0-9_/-]+/i;

function parseArgs(argv) {
  const opts = { root: process.cwd(), localConfig: '', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--local-config' && argv[i + 1]) opts.localConfig = path.resolve(argv[++i]);
    else if (a.startsWith('--local-config=')) opts.localConfig = path.resolve(a.slice('--local-config='.length));
  }
  return opts;
}

function scanBundleHealth(root, relDirs, opts = { checkChunks: false, checkSymlinks: false }) {
  const colonOrZero = [];
  const symlinks = [];
  let scannedDirs = 0;

  const walk = (dir, baseRel, depth) => {
    if (depth > 8) return;
    let items;
    try {
      items = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const item of items) {
      if (item.name === '.git') continue;
      const full = path.join(dir, item.name);
      const rel = `${baseRel}/${item.name}`.replace(/\\/g, '/');
      let st;
      try {
        st = fs.lstatSync(full);
      } catch {
        continue;
      }
      if (st.isSymbolicLink()) {
        if (opts.checkSymlinks && symlinks.length < 20) symlinks.push(rel);
        continue;
      }
      if (st.isDirectory()) {
        if (opts.checkChunks && item.name === 'node_modules' && !opts.checkSymlinks) continue;
        walk(full, rel, depth + 1);
        continue;
      }
      if (opts.checkChunks && st.isFile()) {
        if (item.name.includes(':')) {
          colonOrZero.push(`${rel} (colon-name)`);
        } else if (/\.(?:m?js|cjs)$/i.test(item.name) && st.size === 0) {
          colonOrZero.push(`${rel} (0-byte-js)`);
        } else if (
          /\.(?:m?js|cjs)$/i.test(item.name) &&
          st.size <= 512 * 1024 &&
          /(?:chunks|server|runtime)/i.test(rel)
        ) {
          const txt = readText(full);
          if (txt && TURBOPACK_COLON_CHUNK_RE.test(txt)) {
            colonOrZero.push(`${rel} (turbopack-node-colon-ref)`);
          }
        }
      }
    }
  };

  for (const relDir of relDirs) {
    const abs = path.join(root, relDir);
    if (!fs.existsSync(abs)) continue;
    try {
      if (!fs.statSync(abs).isDirectory()) continue;
    } catch {
      continue;
    }
    scannedDirs += 1;
    walk(abs, relDir.replace(/\\/g, '/'), 0);
  }
  return { scannedDirs, colonOrZero, symlinks };
}

const FEDERATION_SNAPSHOT_RE = /portal-fallback[^/\\]*\.js$/i;
const FEDERATION_SKIP_DIRS = new Set(['.git', 'node_modules', '.next', 'dist', 'build', 'coverage', '.turbo']);

/** Shallow scan (depth <= 3) for generated federation fallback snapshots. */
function findFederationSnapshots(root) {
  const out = [];
  const walk = (dir, depth) => {
    if (depth > 3) return;
    let items;
    try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const item of items) {
      const full = path.join(dir, item.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (item.isDirectory()) {
        if (FEDERATION_SKIP_DIRS.has(item.name)) continue;
        walk(full, depth + 1);
      } else if (item.isFile() && FEDERATION_SNAPSHOT_RE.test(item.name)) {
        out.push({ rel, full });
      }
    }
  };
  walk(root, 0);
  return out.sort((a, b) => a.rel.localeCompare(b.rel)).slice(0, 16);
}

function parseFederationSnapshot(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

/**
 * Audit a portal fallback snapshot payload:
 * - https-only links, no nested dead host (e.g. <subsite>.<main-site>.<domain>), displayUrl matches url host
 * - github.com works must carry a positive numeric githubStars metric (null/non-number = metric key alias bug)
 */
function auditFederationSnapshot(snapshot) {
  const works = Array.isArray(snapshot?.works?.works) ? snapshot.works.works : [];
  const friends = Array.isArray(snapshot?.friends?.friends) ? snapshot.friends.friends : [];
  const linkIssues = [];
  const metricIssues = [];
  const entries = [];
  const push = (label, field, value) => {
    if (typeof value === 'string' && value.trim()) entries.push({ label, field, value: value.trim() });
  };
  for (const w of works) {
    for (const field of ['siteUrl', 'githubUrl', 'screenshotUrl', 'githubStarUrl']) push(`work:${w?.id || '?'}`, field, w?.[field]);
  }
  for (const f of friends) {
    for (const field of ['url', 'pluginUrl']) push(`friend:${f?.id || '?'}`, field, f?.[field]);
  }
  const hosts = new Set();
  const parsed = [];
  for (const e of entries) {
    let u;
    try { u = new URL(e.value); } catch { linkIssues.push(`${e.label}.${e.field} 非法 URL (${e.value})`); continue; }
    if (u.protocol !== 'https:') linkIssues.push(`${e.label}.${e.field} 非 https (${e.value})`);
    hosts.add(u.hostname.toLowerCase());
    parsed.push({ ...e, host: u.hostname.toLowerCase() });
  }
  for (const e of parsed) {
    if (e.host.startsWith('www.')) continue;
    for (const h of hosts) {
      if (h === e.host || h === `www.${e.host}`) continue;
      if (e.host.endsWith(`.${h}`)) {
        linkIssues.push(`${e.label}.${e.field} 疑似嵌套失效主机名 (${e.host} 挂在 ${h} 下)`);
        break;
      }
    }
  }
  for (const f of friends) {
    if (!f || typeof f.displayUrl !== 'string' || typeof f.url !== 'string') continue;
    let host = '';
    try { host = new URL(f.url).hostname.toLowerCase().replace(/^www\./, ''); } catch { continue; }
    const display = f.displayUrl.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    if (display !== host) linkIssues.push(`friend:${f.id || '?'}.displayUrl (${f.displayUrl}) 与 url 主机 (${host}) 不一致`);
  }
  for (const w of works) {
    if (!w) continue;
    const hasStars = w.githubStars !== null && w.githubStars !== undefined;
    if (hasStars && (typeof w.githubStars !== 'number' || !Number.isFinite(w.githubStars))) {
      metricIssues.push(`work:${w.id || '?'}.githubStars 非数值 (${JSON.stringify(w.githubStars)})`);
    }
    let ghHost = '';
    try { ghHost = w.githubUrl ? new URL(w.githubUrl).hostname.toLowerCase() : ''; } catch { ghHost = ''; }
    if (ghHost === 'github.com' && (!hasStars || typeof w.githubStars !== 'number' || w.githubStars <= 0)) {
      metricIssues.push(`work:${w.id || '?'} 有 github.com 仓库但 githubStars 缺失或非正数`);
    }
  }
  return { linkIssues, metricIssues, works: works.length, friends: friends.length };
}

function loadLocalBindingChecks(localConfigPath) {
  const defaultLocal = path.join(__dirname, 'workspace-audit.local.json');
  const cfgPath = localConfigPath || (fs.existsSync(defaultLocal) ? defaultLocal : '');
  if (!cfgPath || !fs.existsSync(cfgPath)) return [];
  try {
    const parsed = JSON.parse(readText(cfgPath) || '{}');
    return Array.isArray(parsed.bindingChecks) ? parsed.bindingChecks : [];
  } catch {
    return [];
  }
}

function readText(filePath) {
  try { return fs.readFileSync(filePath, 'utf8'); } catch { return null; }
}

function sha256File(filePath) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
  } catch {
    return null;
  }
}

function readYamlScalar(text, key) {
  const m = new RegExp(`^\\s*${key}\\s*:\\s*(.+?)\\s*$`, 'm').exec(text || '');
  return m ? m[1].replace(/^["']|["']$/g, '') : null;
}

/** Rough CJK/ASCII hybrid token estimator (1 CJK char ~= 0.7 token, 4 ASCII chars ~= 1 token) */
function estimateTokens(text) {
  let cjk = 0;
  let other = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) || 0;
    if ((code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3000 && code <= 0x303f) || (code >= 0xff00 && code <= 0xffef)) {
      cjk += 1;
    } else {
      other += 1;
    }
  }
  return Math.ceil(cjk * 0.7 + other / 4);
}

function runAudit(root, localConfigPath = '') {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });
  const entries = fs.readdirSync(root, { withFileTypes: true });

  // 1. 核心入口与文档
  const hasPkg = fs.existsSync(path.join(root, 'package.json'));
  const hasReadme = fs.existsSync(path.join(root, 'README.md'));
  const releaseDocs = ['DEPLOY.md', 'docs/DEPLOY.md', 'docs/RELEASE.md', 'docs/guides/RELEASE_DEPLOYMENT.md']
    .filter(rel => fs.existsSync(path.join(root, rel)));
  add(
    'core-files',
    '核心文件与发布文档',
    hasReadme && (hasPkg || fs.existsSync(path.join(root, 'index.html'))),
    'warn',
    `package.json=${hasPkg ? '有' : '无'} · README.md=${hasReadme ? '有' : '缺'} · 发布文档=${releaseDocs.length ? releaseDocs.join(', ') : '未检出'}`
  );

  // 2. 平台绑定记录一致性（从可选 *.local.json 加载本地平台规则）
  const bindingRules = loadLocalBindingChecks(localConfigPath);
  if (bindingRules.length === 0) {
    add('platform-binding', '平台绑定记录完整性', true, 'info', '未配置本地平台绑定规则（可选 workspace-audit.local.json，跳过）');
  } else {
    for (const rule of bindingRules) {
      const fileRe = new RegExp(rule.filePattern, 'i');
      const matched = entries.filter(e => e.isFile() && fileRe.test(e.name)).map(e => e.name);
      const yamlFull = path.join(root, rule.yamlPath);
      const hasYaml = fs.existsSync(yamlFull);
      const checkId = rule.id || 'platform-binding';
      const checkName = rule.name || '平台绑定记录完整性';
      if (matched.length || hasYaml) {
        if (matched.length !== 1 || !hasYaml) {
          add(
            checkId,
            checkName,
            false,
            'error',
            `发现绑定文件=${matched.length} 个（${matched.join(', ') || '无'}），${rule.yamlPath}=${hasYaml ? '存在' : '缺失'}`
          );
        } else {
          const primary = readYamlScalar(readText(path.join(root, matched[0])), rule.primaryKey);
          const secondary = readYamlScalar(readText(yamlFull), rule.secondaryKey);
          const ok = Boolean(primary && secondary && primary === secondary);
          add(
            checkId,
            checkName,
            ok,
            'error',
            ok ? `${matched[0]} 与 ${rule.yamlPath} 一致 (${primary})` : `${rule.primaryKey} (${primary || '空'}) 与 ${rule.secondaryKey} (${secondary || '空'}) 不一致`
          );
        }
      } else {
        add(checkId, checkName, true, 'info', '非当前平台托管项目（跳过）');
      }
    }
  }

  // 3. 版本一致性（package.json vs CHANGELOG.md）
  const pkgRaw = readText(path.join(root, 'package.json'));
  const clRaw = readText(path.join(root, 'CHANGELOG.md'));
  if (pkgRaw && clRaw) {
    let pkgVer = '';
    try { pkgVer = String(JSON.parse(pkgRaw).version || '').trim(); } catch {}
    const clMatch = /^##\s+\[?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\s|$)/m.exec(clRaw);
    const clVer = clMatch ? clMatch[1] : '';
    const ok = Boolean(pkgVer && clVer && pkgVer === clVer);
    add(
      'version-sync',
      '版本号一致性 (package.json vs CHANGELOG.md)',
      ok,
      'error',
      ok ? `一致：v${pkgVer}` : `不一致：package.json=${pkgVer || '空'}，CHANGELOG 最新段=${clVer || '未检出'}`
    );
  } else {
    add('version-sync', '版本号一致性 (package.json vs CHANGELOG.md)', true, 'info', '缺少 package.json 或 CHANGELOG.md（跳过）');
  }

  // 4. 根目录临时脚本、构建时间戳与缓存残留
  const residueFiles = entries
    .filter(e => e.isFile() && RESIDUE_FILE_RE.some(re => re.test(e.name)))
    .map(e => e.name);
  const residueDirs = entries
    .filter(e => e.isDirectory() && RESIDUE_DIR_NAMES.has(e.name))
    .map(e => `${e.name}/`);
  const allResidue = [...residueFiles, ...residueDirs];
  add(
    'root-residue',
    '根目录临时脚本、时间戳与缓存残留',
    allResidue.length === 0,
    'warn',
    allResidue.length ? `发现 ${allResidue.length} 项残留：${allResidue.join(', ')}` : '无临时调试脚本、时间戳或缓存残留'
  );

  // 5. index.html 平台注入残留检查（data-page-node-id）
  const indexHtml = readText(path.join(root, 'index.html'));
  if (indexHtml !== null) {
    const injectCount = (indexHtml.match(/data-page-node-id/g) || []).length;
    add(
      'index-injection',
      'index.html 平台注入残留检查',
      injectCount === 0,
      'error',
      injectCount === 0 ? 'data-page-node-id = 0' : `发现 ${injectCount} 处 data-page-node-id 注入残留（需 git checkout -- index.html 还原）`
    );
  } else {
    add('index-injection', 'index.html 平台注入残留检查', true, 'info', '根目录无 index.html（跳过）');
  }

  // 6. public/downloads/ 单文件 25 MiB 限制
  const dlDir = path.join(root, 'public', 'downloads');
  if (fs.existsSync(dlDir) && fs.statSync(dlDir).isDirectory()) {
    const files = fs.readdirSync(dlDir, { withFileTypes: true }).filter(e => e.isFile());
    const oversized = [];
    for (const f of files) {
      const sz = fs.statSync(path.join(dlDir, f.name)).size;
      if (sz >= CF_MAX_BYTES) {
        oversized.push(`${f.name} (${(sz / (1024 * 1024)).toFixed(2)} MiB)`);
      }
    }
    add(
      'downloads-size',
      'public/downloads/ 单文件 25 MiB 上限',
      oversized.length === 0,
      'error',
      oversized.length ? `超限文件：${oversized.join(', ')}` : `共 ${files.length} 个文件，均在 25 MiB 以内`
    );
  } else {
    add('downloads-size', 'public/downloads/ 单文件 25 MiB 上限', true, 'info', '无 public/downloads/ 目录（跳过）');
  }

  // 7. LICENSE 与子包 packages/*/LICENSE 逐字节哈希一致性
  const rootLicPath = path.join(root, 'LICENSE');
  const pkgsDir = path.join(root, 'packages');
  if (fs.existsSync(rootLicPath) && fs.existsSync(pkgsDir) && fs.statSync(pkgsDir).isDirectory()) {
    const rootHash = sha256File(rootLicPath);
    const subDirs = fs.readdirSync(pkgsDir, { withFileTypes: true }).filter(e => e.isDirectory());
    const mismatched = [];
    let checkedSubs = 0;
    for (const sd of subDirs) {
      const subLic = path.join(pkgsDir, sd.name, 'LICENSE');
      if (!fs.existsSync(subLic)) continue;
      checkedSubs += 1;
      if (sha256File(subLic) !== rootHash) mismatched.push(`packages/${sd.name}/LICENSE`);
    }
    add(
      'license-parity',
      '主包与子包 LICENSE 逐字节一致性',
      mismatched.length === 0,
      'error',
      checkedSubs === 0
        ? 'packages/ 下无子包 LICENSE（跳过）'
        : (mismatched.length === 0 ? `已校验 ${checkedSubs} 个子包 LICENSE，SHA-256 全部一致` : `哈希不一致：${mismatched.join(', ')}`)
    );
  } else {
    add('license-parity', '主包与子包 LICENSE 逐字节一致性', true, 'info', '非多子包开源结构（跳过）');
  }

  // 8. 常驻规则上下文预算估算（AGENTS.md / GEMINI.md）
  const alwaysOnFiles = ['AGENTS.md', 'GEMINI.md'].filter(f => fs.existsSync(path.join(root, f)));
  if (alwaysOnFiles.length > 0) {
    const parts = [];
    let overBudget = [];
    for (const f of alwaysOnFiles) {
      const txt = readText(path.join(root, f)) || '';
      const est = estimateTokens(txt);
      parts.push(`${f}≈${est}tok`);
      if (est > CONTEXT_BUDGET_MAX_TOKENS) overBudget.push(`${f}(≈${est})`);
    }
    add(
      'context-budget',
      `常驻规则上下文预算 (<=${CONTEXT_BUDGET_MAX_TOKENS} tokens)`,
      overBudget.length === 0,
      'warn',
      overBudget.length === 0
        ? `合规：${parts.join(' · ')}`
        : `超出建议预算：${overBudget.join(', ')}（建议将长篇指南拆出按需加载）`
    );
  } else {
    add('context-budget', `常驻规则上下文预算 (<=${CONTEXT_BUDGET_MAX_TOKENS} tokens)`, true, 'info', '无 AGENTS.md / GEMINI.md（跳过）');
  }

  // 9. 作者名错拼检查
  const docCandidates = [
    'README.md',
    'README.zh-CN.md',
    'CHANGELOG.md',
    'ROADMAP.md',
    'AGENTS.md',
    '.github/README.md',
    '.github/README.zh-CN.md'
  ];
  const docsDir = path.join(root, 'docs');
  if (fs.existsSync(docsDir) && fs.statSync(docsDir).isDirectory()) {
    for (const e of fs.readdirSync(docsDir, { withFileTypes: true })) {
      if (e.isFile() && /\.md$/i.test(e.name)) docCandidates.push(path.join('docs', e.name));
    }
  }
  const typoHits = [];
  for (const rel of docCandidates) {
    const txt = readText(path.join(root, rel));
    if (!txt || !BAD_AUTHOR_RE.test(txt)) continue;
    const offending = txt
      .split(/\r?\n/)
      .filter(ln => BAD_AUTHOR_RE.test(ln) && !/严禁|禁写|禁止|不要写|不得出现|错误作者|错拼|forbid|BAD_AUTHOR_RE|typo/i.test(ln));
    if (offending.length > 0) typoHits.push(rel);
  }
  add(
    'author-spelling',
    '作者署名规范检查（禁写 huangmaple / 黄枫）',
    typoHits.length === 0,
    'error',
    typoHits.length ? `发现错误署名：${typoHits.join(', ')}` : `已抽检 ${docCandidates.length} 个候选文档路径，0 处误拼`
  );

  // 10. Git 工作区状态（只读）
  if (fs.existsSync(path.join(root, '.git'))) {
    try {
      const out = execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      const lines = out ? out.split(/\r?\n/).filter(Boolean) : [];
      add(
        'git-clean',
        'Git 工作区干净度',
        lines.length === 0,
        'warn',
        lines.length ? `存在 ${lines.length} 项未提交变更` : '工作区干净'
      );
    } catch {
      add('git-clean', 'Git 工作区干净度', true, 'info', 'git 不可用（跳过）');
    }
  } else {
    add('git-clean', 'Git 工作区干净度', true, 'info', '非 Git 仓库（跳过）');
  }

  // 11. 构建/打包产物 NTFS 冒号分片与 0 字节 JS 分片扫描
  const chunkScan = scanBundleHealth(root, BUNDLE_CHUNK_SCAN_REL_DIRS, { checkChunks: true, checkSymlinks: false });
  if (chunkScan.scannedDirs > 0) {
    add(
      'ntfs-colon-chunks',
      '构建/打包产物 NTFS 冒号与 0 字节 JS 分片扫描',
      chunkScan.colonOrZero.length === 0,
      'error',
      chunkScan.colonOrZero.length
        ? `发现高危分片（NTFS ADS / 0 字节）：${chunkScan.colonOrZero.slice(0, 6).join(', ')}`
        : `已扫描 ${chunkScan.scannedDirs} 个构建/打包目录，0 处冒号分片或 0 字节 JS`
    );
  } else {
    add('ntfs-colon-chunks', '构建/打包产物 NTFS 冒号与 0 字节 JS 分片扫描', true, 'info', '无 bundled-server / .next/server/chunks 目录（跳过）');
  }

  // 12. 桌面打包目录符号链接零残留检查
  const symlinkScan = scanBundleHealth(root, BUNDLE_SYMLINK_SCAN_REL_DIRS, { checkChunks: false, checkSymlinks: true });
  if (symlinkScan.scannedDirs > 0) {
    add(
      'bundled-symlinks',
      '桌面打包目录符号链接零残留检查',
      symlinkScan.symlinks.length === 0,
      'error',
      symlinkScan.symlinks.length
        ? `发现未解引用符号链接：${symlinkScan.symlinks.slice(0, 6).join(', ')}`
        : `已扫描 ${symlinkScan.scannedDirs} 个桌面打包目录，0 处符号链接残留`
    );
  } else {
    add('bundled-symlinks', '桌面打包目录符号链接零残留检查', true, 'info', '无 bundled-server 目录（跳过）');
  }

  // 13/14. 联邦快照（作品矩阵 / 友链）链接与指标卫生
  const snapshots = findFederationSnapshots(root);
  const fedLinkIssues = [];
  const fedMetricIssues = [];
  let parsedSnapshots = 0;
  let snapshotEntries = 0;
  for (const snap of snapshots) {
    const payload = parseFederationSnapshot(readText(snap.full) || '');
    if (!payload) {
      fedLinkIssues.push(`${snap.rel} 无法解析为 JSON 快照`);
      continue;
    }
    parsedSnapshots += 1;
    const res = auditFederationSnapshot(payload);
    snapshotEntries += res.works + res.friends;
    fedLinkIssues.push(...res.linkIssues.map(i => `${snap.rel}: ${i}`));
    fedMetricIssues.push(...res.metricIssues.map(i => `${snap.rel}: ${i}`));
  }
  if (snapshots.length === 0) {
    add('federation-link-hygiene', '联邦快照链接卫生（https / 嵌套主机名 / displayUrl）', true, 'info', '未发现 *portal-fallback*.js 快照（跳过）');
    add('federation-metric-values', '联邦快照 GitHub 星标指标完整性', true, 'info', '未发现 *portal-fallback*.js 快照（跳过）');
  } else {
    add(
      'federation-link-hygiene',
      '联邦快照链接卫生（https / 嵌套主机名 / displayUrl）',
      fedLinkIssues.length === 0,
      'error',
      fedLinkIssues.length
        ? `发现 ${fedLinkIssues.length} 处链接缺陷：${fedLinkIssues.slice(0, 6).join('；')}`
        : `已校验 ${parsedSnapshots}/${snapshots.length} 份快照、${snapshotEntries} 条作品与友链记录，链接均 https 且无嵌套主机名`
    );
    add(
      'federation-metric-values',
      '联邦快照 GitHub 星标指标完整性',
      fedMetricIssues.length === 0,
      'warn',
      fedMetricIssues.length
        ? `发现 ${fedMetricIssues.length} 处指标缺失/非数值（检查 works-metrics 键与作品 id 别名映射）：${fedMetricIssues.slice(0, 6).join('；')}`
        : `已校验 ${parsedSnapshots} 份快照，github.com 仓库均带正数 githubStars`
    );
  }

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { root, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-audit-neg-'));
  try {
    fs.writeFileSync(path.join(sandbox, 'package.json'), JSON.stringify({ name: 'bad-demo', version: '1.2.3' }), 'utf8');
    fs.writeFileSync(path.join(sandbox, 'CHANGELOG.md'), '# Changelog\n\n## [1.0.0] - 2026-01-01\n- drift\n', 'utf8');
    fs.writeFileSync(path.join(sandbox, 'index.html'), '<div data-page-node-id="leak">bad</div>', 'utf8');
    fs.writeFileSync(path.join(sandbox, '_tmp_probe.js'), 'console.log(1)\n', 'utf8');
    const badSnapshot = {
      generatedAt: '2026-01-01T00:00:00.000Z',
      works: {
        works: [
          {
            id: 'demo-app',
            siteUrl: 'https://demo.scale-os.example.test/',
            screenshotUrl: 'https://scale-os.example.test/images/demo.webp',
            githubUrl: 'https://github.com/demo/demo-app',
            githubStars: null
          },
          { id: 'main-site', siteUrl: 'https://scale-os.example.test/', githubStars: 'n/a' }
        ]
      },
      friends: {
        friends: [
          { id: 'demo-friend', url: 'http://demo.scale-os.example.test/', displayUrl: 'old.example.test' }
        ]
      }
    };
    fs.writeFileSync(
      path.join(sandbox, 'maple-portal-fallback.js'),
      `window.__MAPLE_PORTAL_FALLBACK__ = ${JSON.stringify(badSnapshot)};\n`,
      'utf8'
    );
    const chunkDir = path.join(sandbox, 'bundled-server', '.next', 'server', 'chunks');
    fs.mkdirSync(chunkDir, { recursive: true });
    fs.writeFileSync(path.join(chunkDir, 'truncated-chunk.js'), '', 'utf8');
    fs.writeFileSync(path.join(chunkDir, 'webpack-runtime.js'), 'require("./[externals]_node:child_process_abc.js");\n', 'utf8');
    const realTarget = path.join(sandbox, 'real-native-dep');
    fs.mkdirSync(realTarget, { recursive: true });
    const linkDir = path.join(sandbox, 'bundled-server', 'node_modules');
    fs.mkdirSync(linkDir, { recursive: true });
    fs.symlinkSync(realTarget, path.join(linkDir, 'sharp-link'), process.platform === 'win32' ? 'junction' : 'dir');

    const rep = runAudit(sandbox);
    const mustFail = ['version-sync', 'index-injection', 'root-residue', 'ntfs-colon-chunks', 'bundled-symlinks', 'federation-link-hygiene', 'federation-metric-values'];
    const missed = mustFail.filter(id => {
      const c = rep.checks.find(x => x.id === id);
      return !c || c.ok !== false;
    });
    return {
      ok: !rep.ok && missed.length === 0,
      expectedFailures: mustFail,
      caughtFailures: rep.checks.filter(c => !c.ok).map(c => c.id),
      missed
    };
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node workspace-audit.mjs [--root <项目根目录>] [--local-config <local.json>] [--negative-test] [--json]');
    return;
  }
  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== workspace-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? `PASS（${neg.expectedFailures.length} 类工程坏样本全部精准阻断）` : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }
  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) {
    const msg = `目录不存在: ${opts.root}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = runAudit(opts.root, opts.localConfig);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== maple-dev-playbook 项目只读巡检 v2.2 ===\n目标目录: ${report.root}\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
