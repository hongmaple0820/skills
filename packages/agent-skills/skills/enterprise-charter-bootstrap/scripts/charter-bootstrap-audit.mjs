#!/usr/bin/env node
/**
 * enterprise-charter-bootstrap 仓库工程宪章初始化与体检脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（6 项）：
 *   1. charter-present-and-budget：AGENTS.md 存在且常驻预算 <= 1500 tokens
 *   2. charter-core-sections：AGENTS.md 覆盖架构公理、边界信任/Anti-Slop、可执行验证命令与安全红线
 *   3. workflow-profile-valid：.scale/workflow.profile.json 存在且 projectProfile / executionMode 合法
 *   4. ratchet-standards-ready：.scale/engineering-standards.json 存在且启用 ratchet 或 block 模式
 *   5. baseline-file-valid：.scale/engineering-standards-baseline.json 存在且含合法 findings 数组
 *   6. no-charter-slop：AGENTS.md 零 AI 腔空洞修饰（伪对比 / 请放心 / 优雅地 / 无缝地）
 *
 * 用法：
 *   node scripts/charter-bootstrap-audit.mjs --root <项目根目录> [--json]
 *   node scripts/charter-bootstrap-audit.mjs --root <项目根目录> --init [--profile <id>] [--name <项目名>] [--json]
 *   node scripts/charter-bootstrap-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');

const MAX_CHARTER_TOKENS = 1500;
const VALID_PROFILES = new Set(['web-app', 'desktop-native', 'agent-runtime', 'backend-service', 'static-site', 'monorepo']);
const VALID_EXEC_MODES = new Set(['interactive', 'background-unattended', 'always-on']);
const ARCH_RE = /(?:Widest\s+First|Minimal\s+Entropy|SSOT|Correct\s+by\s+Construction|Capability\s+Seam|根因优先|单一事实源)/i;
const BOUNDARY_RE = /(?:external\s+boundar|Anti-Slop|empty\s+catch|fail\s+loud|外部边界|过度防御|静态类型)/i;
const VERIFY_CMD_RE = /\b(?:npm\s+run|npm\s+test|pnpm|vitest|pytest|cargo\s+test|go\s+test|make\s+\w+|scale\s+\w+)\b/i;
const REDLINE_RE = /(?:--no-verify|git\s+push|\.env|secrets|严禁|禁止|never)/i;
const SLOP_RE = /并非[^，。,\n]{1,20}[，,]?\s*而是|请放心|优雅地|无缝地|\brest\s+assured\b|\bseamlessly\b/i;

function parseArgs(argv) {
  const opts = { root: process.cwd(), init: false, profile: '', name: '', json: false, negativeTest: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--init') opts.init = true;
    else if (a === '--negative-test') opts.negativeTest = true;
    else if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
    else if (a.startsWith('--root=')) opts.root = path.resolve(a.slice('--root='.length));
    else if (a === '--profile' && argv[i + 1]) opts.profile = argv[++i].trim();
    else if (a.startsWith('--profile=')) opts.profile = a.slice('--profile='.length).trim();
    else if (a === '--name' && argv[i + 1]) opts.name = argv[++i].trim();
    else if (a.startsWith('--name=')) opts.name = a.slice('--name='.length).trim();
  }
  return opts;
}

function readText(p) {
  try { return fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''); } catch { return null; }
}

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

function inferProfile(rootDir) {
  if (fs.existsSync(path.join(rootDir, 'src-tauri')) || fs.existsSync(path.join(rootDir, 'electron-builder.yml'))) {
    return 'desktop-native';
  }
  const pkgRaw = readText(path.join(rootDir, 'package.json'));
  if (pkgRaw) {
    try {
      const pkg = JSON.parse(pkgRaw);
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (fs.existsSync(path.join(rootDir, 'pnpm-workspace.yaml')) || Array.isArray(pkg.workspaces)) return 'monorepo';
      if ('@modelcontextprotocol/sdk' in deps) return 'agent-runtime';
      if ('react' in deps || 'vue' in deps || 'next' in deps || 'vite' in deps) return 'web-app';
      if ('hono' in deps || 'express' in deps || 'fastify' in deps) return 'backend-service';
    } catch {
      // Unreadable package.json falls through to non-Node heuristics.
    }
  }
  if (fs.existsSync(path.join(rootDir, 'go.mod')) || fs.existsSync(path.join(rootDir, 'pyproject.toml'))) return 'backend-service';
  if (fs.existsSync(path.join(rootDir, 'index.html')) || fs.existsSync(path.join(rootDir, 'docs', 'index.html'))) return 'static-site';
  return 'agent-runtime';
}

export function bootstrapCharter(rootDir, options = {}) {
  const profile = options.profile && VALID_PROFILES.has(options.profile) ? options.profile : inferProfile(rootDir);
  const projectName = options.name || path.basename(rootDir) || 'Project';
  const created = [];
  const skipped = [];

  const writeIfAbsent = (relPath, content) => {
    const full = path.join(rootDir, relPath);
    if (fs.existsSync(full)) {
      skipped.push(relPath);
      return;
    }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
    created.push(relPath);
  };

  const tplPath = path.join(SKILL_ROOT, 'templates', 'AGENTS.enterprise-template.md');
  const tplRaw = readText(tplPath) || '# AGENTS.md — {{PROJECT_NAME}}\n';
  const agentsContent = tplRaw
    .replace(/\{\{PROJECT_NAME\}\}/g, projectName)
    .replace(/\{\{PROJECT_PROFILE\}\}/g, profile);
  writeIfAbsent('AGENTS.md', agentsContent);

  writeIfAbsent(
    '.scale/workflow.profile.json',
    JSON.stringify({
      version: 1,
      projectProfile: profile,
      executionMode: 'interactive',
      base: {
        skills: ['planning', 'code-review', 'tdd'],
        gates: ['docs:health', 'standards:ratchet', 'typecheck', 'lint'],
        verificationLadder: ['static', 'typecheck', 'focused-unit', 'built-smoke'],
        collaboration: 'single-agent'
      },
      patches: { disableGates: [], extraSkills: [], extraGates: [] }
    }, null, 2) + '\n'
  );

  writeIfAbsent(
    '.scale/engineering-standards.json',
    JSON.stringify({
      version: 1,
      mode: 'block',
      ratchet: {
        enabled: true,
        enforcePerFileCounts: true,
        failOnStaleBaseline: false,
        ruleMaturity: {
          'empty-catch': 'blocking',
          'hardcoded-secret': 'blocking',
          'sensitive-log': 'blocking',
          'ts-ignore': 'blocking',
          'type-escape': 'soak',
          'unknown-cast': 'experimental'
        }
      },
      blockingRules: [],
      allowedFindingPatterns: [],
      baselineFindings: []
    }, null, 2) + '\n'
  );

  writeIfAbsent(
    '.scale/engineering-standards-baseline.json',
    JSON.stringify({
      version: 1,
      generatedAt: '',
      scope: 'Legacy findings tracked separately. New findings must be fixed before completion.',
      findings: []
    }, null, 2) + '\n'
  );

  return { ok: true, root: rootDir, profile, projectName, created, skipped };
}

export function auditCharter(rootDir) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  // 1. AGENTS.md present & <= 1500 tokens
  const agentsPath = path.join(rootDir, 'AGENTS.md');
  const agentsRaw = readText(agentsPath);
  if (agentsRaw === null) {
    add('charter-present-and-budget', `AGENTS.md 存在性与常驻预算 (<=${MAX_CHARTER_TOKENS} tokens)`, false, 'error', '缺少根目录 AGENTS.md');
  } else {
    const tok = estimateTokens(agentsRaw);
    add(
      'charter-present-and-budget',
      `AGENTS.md 存在性与常驻预算 (<=${MAX_CHARTER_TOKENS} tokens)`,
      tok <= MAX_CHARTER_TOKENS,
      'error',
      tok <= MAX_CHARTER_TOKENS ? `AGENTS.md ≈ ${tok} tokens` : `AGENTS.md 体积超标 (≈ ${tok} > ${MAX_CHARTER_TOKENS} tokens)`
    );
  }

  // 2. Core charter sections
  const missingSections = [];
  if (!agentsRaw) {
    missingSections.push('AGENTS.md 缺失');
  } else {
    if (!ARCH_RE.test(agentsRaw)) missingSections.push('架构公理(Widest First/Minimal Entropy/SSOT)');
    if (!BOUNDARY_RE.test(agentsRaw)) missingSections.push('Anti-Slop 边界信任纪律');
    if (!VERIFY_CMD_RE.test(agentsRaw)) missingSections.push('可执行验证命令');
    if (!REDLINE_RE.test(agentsRaw)) missingSections.push('安全与不可逾越红线');
  }
  add(
    'charter-core-sections',
    '工程宪章四大核心条款完整性',
    missingSections.length === 0,
    'error',
    missingSections.length ? `缺少核心条款：${missingSections.join('、')}` : '架构公理、边界信任、验证命令与安全红线齐全'
  );

  // 3. .scale/workflow.profile.json validity
  const profilePath = path.join(rootDir, '.scale', 'workflow.profile.json');
  const profileRaw = readText(profilePath);
  let profileOk = false;
  let profileDetail = '缺少 .scale/workflow.profile.json';
  if (profileRaw !== null) {
    try {
      const parsed = JSON.parse(profileRaw);
      const validP = VALID_PROFILES.has(parsed?.projectProfile);
      const execMode = parsed?.executionMode ?? 'interactive';
      const validM = VALID_EXEC_MODES.has(execMode);
      if (validP && validM) {
        profileOk = true;
        profileDetail = `projectProfile=${parsed.projectProfile}, executionMode=${execMode}`;
      } else {
        profileDetail = `projectProfile(${String(parsed?.projectProfile)}) 或 executionMode(${String(execMode)}) 非法`;
      }
    } catch (err) {
      profileDetail = `JSON 解析失败 (${err.message})`;
    }
  }
  add('workflow-profile-valid', '.scale/workflow.profile.json 动态编排画像合法性', profileOk, 'error', profileDetail);

  // 4. .scale/engineering-standards.json Ratchet readiness
  const stdPath = path.join(rootDir, '.scale', 'engineering-standards.json');
  const stdRaw = readText(stdPath);
  let stdOk = false;
  let stdDetail = '缺少 .scale/engineering-standards.json';
  if (stdRaw !== null) {
    try {
      const parsed = JSON.parse(stdRaw);
      const ratchetEnabled = parsed?.ratchet?.enabled === true;
      const modeBlock = parsed?.mode === 'block';
      if (ratchetEnabled || modeBlock) {
        stdOk = true;
        stdDetail = `mode=${parsed?.mode ?? 'warn'}, ratchet.enabled=${ratchetEnabled}`;
      } else {
        stdDetail = '未开启 mode="block" 或 ratchet.enabled=true（仅弱告警模式）';
      }
    } catch (err) {
      stdDetail = `JSON 解析失败 (${err.message})`;
    }
  }
  add('ratchet-standards-ready', '.scale/engineering-standards.json 棘轮阻断就绪', stdOk, 'error', stdDetail);

  // 5. .scale/engineering-standards-baseline.json validity
  const basePath = path.join(rootDir, '.scale', 'engineering-standards-baseline.json');
  const baseRaw = readText(basePath);
  let baseOk = false;
  let baseDetail = '缺少 .scale/engineering-standards-baseline.json';
  if (baseRaw !== null) {
    try {
      const parsed = JSON.parse(baseRaw);
      if (Array.isArray(parsed?.findings)) {
        baseOk = true;
        baseDetail = `已锁定基线条目 ${parsed.findings.length} 条`;
      } else {
        baseDetail = 'findings 字段不是数组';
      }
    } catch (err) {
      baseDetail = `JSON 解析失败 (${err.message})`;
    }
  }
  add('baseline-file-valid', '.scale/engineering-standards-baseline.json 基线结构合法性', baseOk, 'error', baseDetail);

  // 6. Zero AI copy slop in AGENTS.md
  const slopHits = [];
  if (agentsRaw) {
    let inFence = false;
    agentsRaw.split(/\r?\n/).forEach((ln, idx) => {
      if (/^\s*```/.test(ln)) { inFence = !inFence; return; }
      if (inFence || /copy-slop-ignore|禁|严禁|forbid|strip\s+AI/i.test(ln)) return;
      const m = SLOP_RE.exec(ln);
      if (m) slopHits.push(`AGENTS.md:${idx + 1} (${m[0]})`);
    });
  }
  add(
    'no-charter-slop',
    '工程宪章零 AI 腔修饰',
    slopHits.length === 0,
    'error',
    slopHits.length ? `检出 AI 腔修饰：${slopHits.slice(0, 5).join('；')}` : 'AGENTS.md 无空洞安抚或伪对比修饰'
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { root: rootDir, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const badBox = fs.mkdtempSync(path.join(os.tmpdir(), 'charter-neg-bad-'));
  const goodBox = fs.mkdtempSync(path.join(os.tmpdir(), 'charter-neg-good-'));
  try {
    // 1. Dirty repo must fail all 6 checks
    fs.writeFileSync(
      path.join(badBox, 'AGENTS.md'),
      '# AGENTS.md\n\n这并非普通文档，请放心无缝地推进。\n' + 'bloat token filler '.repeat(1200),
      'utf8'
    );
    fs.mkdirSync(path.join(badBox, '.scale'), { recursive: true });
    fs.writeFileSync(path.join(badBox, '.scale', 'workflow.profile.json'), JSON.stringify({ projectProfile: 'unknown' }), 'utf8');
    fs.writeFileSync(path.join(badBox, '.scale', 'engineering-standards.json'), JSON.stringify({ version: 1, mode: 'warn' }), 'utf8');
    const badRep = auditCharter(badBox);
    const mustFail = [
      'charter-present-and-budget',
      'charter-core-sections',
      'workflow-profile-valid',
      'ratchet-standards-ready',
      'baseline-file-valid',
      'no-charter-slop'
    ];
    const missed = mustFail.filter(id => {
      const c = badRep.checks.find(x => x.id === id);
      return !c || c.ok !== false;
    });

    // 2. Clean bootstrap must pass all 6 checks AND never overwrite pre-existing AGENTS.md
    const initRes = bootstrapCharter(goodBox, { profile: 'agent-runtime', name: 'Demo' });
    const goodRep = auditCharter(goodBox);
    const sentinel = '# Existing User Charter\n';
    const preserveBox = fs.mkdtempSync(path.join(os.tmpdir(), 'charter-neg-keep-'));
    let preserved = false;
    try {
      fs.writeFileSync(path.join(preserveBox, 'AGENTS.md'), sentinel, 'utf8');
      const rerun = bootstrapCharter(preserveBox, { profile: 'web-app', name: 'Keep' });
      preserved = rerun.skipped.includes('AGENTS.md') && readText(path.join(preserveBox, 'AGENTS.md')) === sentinel;
    } finally {
      fs.rmSync(preserveBox, { recursive: true, force: true });
    }

    return {
      ok: !badRep.ok && missed.length === 0 && goodRep.ok && initRes.created.length === 4 && preserved,
      expectedFailures: mustFail,
      caughtFailures: badRep.checks.filter(c => !c.ok).map(c => c.id),
      missed,
      goodBootstrapPassed: goodRep.ok,
      preservedUserAgents: preserved
    };
  } finally {
    fs.rmSync(badBox, { recursive: true, force: true });
    fs.rmSync(goodBox, { recursive: true, force: true });
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/charter-bootstrap-audit.mjs [--root <项目目录>] [--init] [--profile <id>] [--name <项目名>] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== charter-bootstrap-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`健康初始化通过: ${neg.goodBootstrapPassed} · 保留已有 AGENTS.md: ${neg.preservedUserAgents}`);
      console.log(`结论: ${neg.ok ? 'PASS（6 类宪章违规全部精准阻断且初始化安全无覆盖）' : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) {
    const msg = `目录不存在: ${opts.root}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  let initReport = null;
  if (opts.init) {
    initReport = bootstrapCharter(opts.root, { profile: opts.profile, name: opts.name });
  }

  const report = auditCharter(opts.root);
  if (opts.json) {
    console.log(JSON.stringify(initReport ? { init: initReport, ...report } : report, null, 2));
  } else {
    if (initReport) {
      console.log(`\n=== enterprise-charter-bootstrap 初始化 (${initReport.profile}) ===`);
      console.log(`新建: ${initReport.created.join(', ') || '无'} · 跳过(保留已有): ${initReport.skipped.join(', ') || '无'}`);
    }
    console.log(`\n=== enterprise-charter-bootstrap 宪章与棘轮体检 ===\n目标目录: ${report.root}\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
