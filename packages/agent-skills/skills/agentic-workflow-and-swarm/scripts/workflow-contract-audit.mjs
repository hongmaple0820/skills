#!/usr/bin/env node
/**
 * agentic-workflow-and-swarm 仓库工程治理契约静态审计脚本（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（7 项）：
 *   1. always-on-budget：AGENTS.md / GEMINI.md / CLAUDE.md 每个常驻规则 <= 1500 tokens
 *   2. verification-gate-command：常驻规则中必须声明可执行验证命令（如 npm test / pytest / verify / skills-health）
 *   3. redline-boundaries：常驻规则必须明确安全与破坏性操作边界（git push / .env / secrets / lockfile）
 *   4. no-dead-doc-refs：常驻规则引用的相对路径（.md/.json/.mjs/.ts/.py）在磁盘真实存在
 *   5. author-reviewer-separation：检查是否声明独立验证或实证纪律（未声明报 warn）
 *   6. no-ai-copy-slop-in-rules：拦截常驻规则中的 AI 腔空洞修饰（并非...而是/请放心/优雅地/无缝地/seamlessly）
 *   7. ratchet-and-profile-readiness：若存在 .scale/workflow.profile.json 或 .scale/engineering-standards.json 则强校验 JSON 与核心字段合法性
 *
 * 用法：
 *   node scripts/workflow-contract-audit.mjs --root <项目根目录> [--json]
 *   node scripts/workflow-contract-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAX_ALWAYS_ON_TOKENS = 1500;
const ALWAYS_ON_FILES = ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md'];
const GATE_CMD_RE = /\b(?:npm\s+run|npm\s+test|pytest|vitest|cargo\s+test|make\s+\w+|node\s+[\w./-]+\.m?js|scale\s+\w+|verify)\b/i;
const REDLINE_RE = /(?:git\s+push|\.env|secrets|lockfile|package-lock|严禁|禁止|never|forbid)/i;
const SEPARATION_RE = /(?:@verifier|独立|separate\s+reviewer|实证|evidence|never\s+self-approve|未经验证|未运行验证)/i;
const VALID_PROJECT_PROFILES = new Set(['web-app', 'desktop-native', 'agent-runtime', 'backend-service', 'static-site', 'monorepo']);
const RULE_SLOP_RE = /并非[^，。,\n]{1,20}[，,]?\s*而是|请放心|优雅地|无缝地|\brest\s+assured\b|\bseamlessly\b/i;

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

export function auditWorkflowContract(rootDir) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const found = ALWAYS_ON_FILES
    .map(name => ({ name, full: path.join(rootDir, name), content: readText(path.join(rootDir, name)) }))
    .filter(item => item.content !== null);

  if (found.length === 0) {
    add('always-on-present', '常驻协作入口存在性', false, 'error', '缺少 AGENTS.md / GEMINI.md / CLAUDE.md');
    return { root: rootDir, files: [], ok: false, errors: 1, warnings: 0, checks };
  }

  // 1. Always-on token budget
  const overBudget = [];
  const budgets = [];
  for (const f of found) {
    const tok = estimateTokens(f.content);
    budgets.push(`${f.name}≈${tok}tok`);
    if (tok > MAX_ALWAYS_ON_TOKENS) overBudget.push(`${f.name}(≈${tok})`);
  }
  add(
    'always-on-budget',
    `常驻规则上下文预算 (<=${MAX_ALWAYS_ON_TOKENS} tokens)`,
    overBudget.length === 0,
    'error',
    overBudget.length ? `超出预算：${overBudget.join(', ')}` : `合规：${budgets.join(' · ')}`
  );

  const combined = found.map(f => f.content).join('\n');

  // 2. Executable verification gate command
  const hasGateCmd = GATE_CMD_RE.test(combined);
  add(
    'verification-gate-command',
    '声明可执行验证门禁命令',
    hasGateCmd,
    'error',
    hasGateCmd ? '已在常驻规则中声明可执行测试或门禁命令' : '常驻规则缺少可执行测试或校验命令（纯口头规则无效）'
  );

  // 3. Redline safety boundaries
  const hasRedlines = REDLINE_RE.test(combined);
  add(
    'redline-boundaries',
    '安全与不可逾越红线声明',
    hasRedlines,
    'error',
    hasRedlines ? '已明确安全/发布红线约束' : '缺少 git push / 密钥 / lockfile 等明确红线约束'
  );

  // 4. Dead doc/script references inside always-on files
  const deadRefs = [];
  for (const f of found) {
    for (const m of f.content.matchAll(/`([A-Za-z0-9._/-]+\.(?:md|json|mjs|js|ts|py|ps1|sh))`/g)) {
      const rel = m[1];
      if (/^(?:README|CHANGELOG|ROADMAP|LICENSE|SKILL)\.md$/i.test(rel) && !rel.includes('/')) continue;
      if (rel.includes('*') || rel.startsWith('http') || rel.includes('<')) continue;
      if (!rel.includes('/') && !fs.existsSync(path.join(rootDir, rel))) {
        if (/\.local\./i.test(rel)) continue;
      }
      if (rel.includes('/') && !/\.local\./i.test(rel) && !fs.existsSync(path.join(rootDir, rel))) {
        deadRefs.push(`${f.name} -> ${rel}`);
      }
    }
    for (const m of f.content.matchAll(/\[[^\]]+\]\(([^)#\s]+\.(?:md|json|mjs|ts|py))\)/g)) {
      const rel = m[1];
      if (/^https?:\/\//i.test(rel) || rel.includes('<')) continue;
      if (!fs.existsSync(path.join(rootDir, rel))) {
        deadRefs.push(`${f.name} -> ${rel}`);
      }
    }
  }
  add(
    'no-dead-doc-refs',
    '常驻规则引用路径真实存在（零断链）',
    deadRefs.length === 0,
    'error',
    deadRefs.length ? `存在断链路径：${deadRefs.slice(0, 6).join('；')}` : '常驻规则中引用的仓库路径全部有效'
  );

  // 5. Evidence & reviewer separation discipline
  const hasSeparation = SEPARATION_RE.test(combined);
  add(
    'author-reviewer-separation',
    '实证优先与读写分离校验纪律',
    hasSeparation,
    'warn',
    hasSeparation ? '已包含实证输出或独立评审纪律' : '建议在常驻规则补充实证输出与独立评审要求'
  );

  // 6. Anti-AI-slop hygiene in always-on rules
  const slopHits = [];
  for (const f of found) {
    const lines = f.content.split(/\r?\n/);
    let inFence = false;
    lines.forEach((ln, idx) => {
      if (/^\s*```/.test(ln)) { inFence = !inFence; return; }
      if (inFence || /copy-slop-ignore|禁|严禁|forbid|删除|剔除/i.test(ln)) return;
      const m = RULE_SLOP_RE.exec(ln);
      if (m) slopHits.push(`${f.name}:${idx + 1} (${m[0]})`);
    });
  }
  add(
    'no-ai-copy-slop-in-rules',
    '常驻规则去 AI 腔卫生（禁空洞修饰与伪对比）',
    slopHits.length === 0,
    'error',
    slopHits.length ? `常驻规则检出 AI 腔修饰：${slopHits.slice(0, 5).join('；')}` : '常驻规则简洁直白，0 处 AI 腔修饰'
  );

  // 7. Dynamic workflow.profile.json & Ratchet standards schema check (when present)
  const profilePath = path.join(rootDir, '.scale', 'workflow.profile.json');
  const standardsPath = path.join(rootDir, '.scale', 'engineering-standards.json');
  const schemaErrors = [];
  let checkedScaleConfigs = 0;

  if (fs.existsSync(profilePath)) {
    checkedScaleConfigs += 1;
    try {
      const prof = JSON.parse(readText(profilePath) || '');
      if (!prof || typeof prof !== 'object' || !VALID_PROJECT_PROFILES.has(prof.projectProfile)) {
        schemaErrors.push(`.scale/workflow.profile.json 的 projectProfile 非法 (${String(prof?.projectProfile)})`);
      }
    } catch (err) {
      schemaErrors.push(`.scale/workflow.profile.json JSON 解析失败 (${err.message})`);
    }
  }
  if (fs.existsSync(standardsPath)) {
    checkedScaleConfigs += 1;
    try {
      const std = JSON.parse(readText(standardsPath) || '');
      if (!std || typeof std !== 'object') {
        schemaErrors.push('.scale/engineering-standards.json 须为 JSON 对象');
      }
    } catch (err) {
      schemaErrors.push(`.scale/engineering-standards.json JSON 解析失败 (${err.message})`);
    }
  }
  add(
    'ratchet-and-profile-readiness',
    '动态 workflow.profile.json 与棘轮配置结构合法性',
    schemaErrors.length === 0,
    'error',
    checkedScaleConfigs === 0
      ? '未配置 .scale/workflow.profile.json 或 engineering-standards.json（跳过）'
      : (schemaErrors.length ? schemaErrors.join('；') : `已核验 ${checkedScaleConfigs} 份 .scale 编排与棘轮配置结构合法`)
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { root: rootDir, files: found.map(f => f.name), ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-contract-neg-'));
  try {
    const bloated = '# AGENTS.md\n\n这并非普通规范，请放心优雅地交付，详见 `docs/missing-guide.md`。\n' + 'verbose rule word '.repeat(1200);
    fs.writeFileSync(path.join(sandbox, 'AGENTS.md'), bloated, 'utf8');
    fs.mkdirSync(path.join(sandbox, '.scale'), { recursive: true });
    fs.writeFileSync(path.join(sandbox, '.scale', 'workflow.profile.json'), JSON.stringify({ projectProfile: 'invalid-profile' }), 'utf8');
    const rep = auditWorkflowContract(sandbox);
    const mustFail = [
      'always-on-budget',
      'verification-gate-command',
      'redline-boundaries',
      'no-dead-doc-refs',
      'author-reviewer-separation',
      'no-ai-copy-slop-in-rules',
      'ratchet-and-profile-readiness'
    ];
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
    console.log('用法: node scripts/workflow-contract-audit.mjs [--root <项目根目录>] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== workflow-contract-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? `PASS（${neg.expectedFailures.length} 类治理契约违规全部精准阻断）` : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) {
    const msg = `目录不存在: ${opts.root}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditWorkflowContract(opts.root);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== agentic-workflow-and-swarm 工程治理契约审计 ===\n目标目录: ${report.root}（文件: ${report.files.join(', ')}）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
