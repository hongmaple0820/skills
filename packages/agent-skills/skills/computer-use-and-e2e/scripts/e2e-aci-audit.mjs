#!/usr/bin/env node
/**
 * computer-use-and-e2e 端到端测试与电脑控制脚本反模式静态审计（零 npm 依赖 ESM，Node >= 18）
 *
 * 检查项（7 项）：
 *   1. no-hard-sleep：拦截 waitForTimeout(...) / page.waitFor(<number>) 等硬编码毫秒死等
 *   2. no-blind-coords：拦截无 setViewportSize / deviceScaleFactor 视口锁定的裸 mouse.click(x, y)
 *   3. post-state-assertions：拦截包含 goto/click 交互但缺少 expect/assert 后置断言的空壳脚本
 *   4. runtime-error-trap：校验 E2E 脚本目录挂载了 pageerror 或 console 错误监听
 *   5. no-fragile-nth-chain：拦截连续两级及以上 :nth-child(...) 脆弱链式选择器
 *   6. no-test-cheat-or-wallclock：拦截无条件 .skip/.only 与普通单测中的墙钟耗时断言
 *   7. windows-native-cua-safety：检出 Windows Win32/UIA 源码时校验 CUIAutomation8/SetAutoSetFocus、WM_NULL 探活与 LLMHF_INJECTED/HOOK_LOST 安全钩子
 *
 * 用法：
 *   node scripts/e2e-aci-audit.mjs --root <项目或E2E目录> [--json]
 *   node scripts/e2e-aci-audit.mjs --negative-test [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.tmp', '.vitest', 'playwright-report', 'test-results', 'target']);
const SCRIPT_EXT_RE = /\.(?:[cm]?[jt]s|tsx|jsx|rs)$/i;
const E2E_FILE_RE = /(?:e2e|playwright|spec|test|browser|cua|gui|computer|uia|safety_hook|win_native)[._-]?.*\.(?:[cm]?[jt]s|tsx|jsx|rs)$/i;
const PERF_FILE_RE = /\.performance\.(?:test|spec)\.[cm]?[jt]sx?$/i;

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

function collectE2eScripts(dir, out = [], depth = 0) {
  if (depth > 5 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      collectE2eScripts(path.join(dir, e.name), out, depth + 1);
    } else if (e.isFile() && SCRIPT_EXT_RE.test(e.name)) {
      const full = path.join(dir, e.name);
      const norm = full.replace(/\\/g, '/');
      if (E2E_FILE_RE.test(e.name) || /\/(?:e2e|playwright|tests\/ui|tests\/browser|win-native-mcp)\//i.test(norm)) {
        out.push(full);
      }
    }
  }
  return out;
}

export function auditE2eDirectory(rootDir) {
  const checks = [];
  const add = (id, name, ok, level, detail) => checks.push({ id, name, ok, level, detail });

  const files = collectE2eScripts(rootDir);
  if (files.length === 0) {
    add('files-present', 'E2E / 电脑控制脚本发现', false, 'error', `未在 ${rootDir} 检出任何 E2E 或自动化脚本`);
    return { targetDir: rootDir, fileCount: 0, ok: false, errors: 1, warnings: 0, checks };
  }

  const sleepHits = [];
  const coordHits = [];
  const missingAssertFiles = [];
  const nthChainHits = [];
  const testCheatHits = [];
  const winCuaIssues = [];
  let hasErrorTrap = false;
  let jsFileCount = 0;
  let winCuaDetected = false;

  for (const file of files) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    const isRust = /\.rs$/i.test(file);

    if (!isRust) {
      jsFileCount += 1;
      const isPerf = PERF_FILE_RE.test(rel);
      lines.forEach((ln, idx) => {
        if (/audit-ignore/i.test(ln)) return;
        if (/\.(?:waitForTimeout|sleep)\s*\(\s*\d+/i.test(ln) || /page\.waitFor\s*\(\s*\d+/i.test(ln)) {
          sleepHits.push(`${rel}:${idx + 1}`);
        }
        if (/(?:nth-child|nth-of-type)\s*\([^)]+\)[\s\S]{0,60}(?:nth-child|nth-of-type)\s*\(/i.test(ln)) {
          nthChainHits.push(`${rel}:${idx + 1}`);
        }
        if (/^\s*(?:(?:describe|it|test)\.(?:only|skip)|(?:fit|xit))\s*\(/.test(ln)) {
          testCheatHits.push(`${rel}:${idx + 1} (无条件 .skip/.only)`);
        }
        if (!isPerf && /\bexpect\s*\(\s*(?:elapsed(?:Ms)?|duration(?:Ms)?|latency(?:Ms)?|Date\.now\s*\(\)\s*-|performance\.now\s*\(\)\s*-)[^)]*\)\s*\.\s*toBeLessThan(?:OrEqual)?\s*\(/.test(ln)) {
          testCheatHits.push(`${rel}:${idx + 1} (普通单测墙钟耗时断言)`);
        }
      });

      const hasBlindMouse = /\bmouse\.(?:click|move)\s*\(\s*\d+\s*,\s*\d+/i.test(content);
      const hasViewportLock = /\b(?:setViewportSize|deviceScaleFactor|viewport)\b/i.test(content);
      if (hasBlindMouse && !hasViewportLock) {
        coordHits.push(rel);
      }

      const hasInteraction = /\b(?:goto|click|fill|press)\s*\(/i.test(content);
      const hasAssertion = /\b(?:expect|assert)\b/i.test(content);
      if (hasInteraction && !hasAssertion) {
        missingAssertFiles.push(rel);
      }

      if (/page\.on\s*\(\s*['"](?:pageerror|console)['"]/i.test(content)) {
        hasErrorTrap = true;
      }
    }

    // Check Windows native CUA hardening invariants when actual Win32/UIA call sites appear
    const hasOldUiaInstantiation = /(?:CoCreateInstance\s*\([^;\n]*\bCUIAutomation\b|&CUIAutomation\b)/.test(content);
    const hasAttachCall = /\bAttachThreadInput\s*\(/.test(content);
    const hasHookInstallCall = /\bSetWindowsHookExW?\s*\(/.test(content);
    if (hasOldUiaInstantiation || hasAttachCall || hasHookInstallCall) {
      winCuaDetected = true;
      if (hasOldUiaInstantiation && !/\bCUIAutomation8\b/.test(content) && !/\bSetAutoSetFocus\b/.test(content)) {
        winCuaIssues.push(`${rel}: 使用旧版 CUIAutomation 且未见 CUIAutomation8 / SetAutoSetFocus(false) 后台防偷焦点`);
      }
      if (hasAttachCall && !/\b(?:SendMessageTimeoutW?|WM_NULL|SMTO_ABORTIFHUNG)\b/.test(content)) {
        winCuaIssues.push(`${rel}: AttachThreadInput 缺少 WM_NULL / SendMessageTimeoutW 探活，遇无响应窗口易挂死`);
      }
      if (hasHookInstallCall && !/\b(?:LLMHF_INJECTED|LLKHF_INJECTED|HOOK_LOST)\b/.test(content)) {
        winCuaIssues.push(`${rel}: LL 钩子缺少注入标志三态溯源 (LLMHF_INJECTED/LLKHF_INJECTED) 或 HOOK_LOST Fail-Safe`);
      }
    }
  }

  add(
    'no-hard-sleep',
    '零硬编码死等（禁 waitForTimeout / sleep）',
    sleepHits.length === 0,
    'error',
    sleepHits.length ? `检出硬编码等待：${sleepHits.slice(0, 6).join(', ')}` : `已核验 ${files.length} 个脚本，0 处硬编码死等`
  );

  add(
    'no-blind-coords',
    '坐标点击须锁定视口与缩放（禁盲点坐标）',
    coordHits.length === 0,
    'error',
    coordHits.length ? `存在未锁定 viewport/deviceScaleFactor 的裸坐标点击：${coordHits.join(', ')}` : '无未锁定视口的盲点坐标调用'
  );

  add(
    'post-state-assertions',
    'OSWorld 式执行后置状态断言完备性',
    missingAssertFiles.length === 0,
    'error',
    missingAssertFiles.length ? `存在只操作不校验状态的空壳脚本：${missingAssertFiles.join(', ')}` : '所有交互脚本均包含真实状态断言'
  );

  add(
    'runtime-error-trap',
    '运行时异常捕获（pageerror / console.error 监听）',
    jsFileCount === 0 || hasErrorTrap,
    'error',
    jsFileCount === 0
      ? '未检出浏览器 JS/TS 脚本（跳过 pageerror 监听检查）'
      : (hasErrorTrap ? '已配置 pageerror / console 监听捕获页面运行时报错' : '整个 E2E 套件未检出 pageerror 或 console 错误监听')
  );

  add(
    'no-fragile-nth-chain',
    '抗脆性选择器纪律（禁多级 nth-child 长链）',
    nthChainHits.length === 0,
    'warn',
    nthChainHits.length ? `发现多级 nth 链式选择器：${nthChainHits.slice(0, 5).join(', ')}` : '无多级 nth-child 脆性选择器'
  );

  add(
    'no-test-cheat-or-wallclock',
    '反测试作弊与反墙钟脆性（禁 .skip/.only 及单测墙钟断言）',
    testCheatHits.length === 0,
    'error',
    testCheatHits.length ? `检出测试反模式：${testCheatHits.slice(0, 5).join('；')}` : '0 处无条件 .skip/.only 或普通单测墙钟耗时断言'
  );

  add(
    'windows-native-cua-safety',
    'Windows 原生 CUA 安全基线（CUIAutomation8 / WM_NULL / 三态钩子）',
    winCuaIssues.length === 0,
    'error',
    winCuaDetected
      ? (winCuaIssues.length ? winCuaIssues.join('；') : 'Windows 原生 UIA/钩子/后台输入安全基线均齐备')
      : '未检出 Windows 原生 Win32/UIA 源码（不适用，跳过）'
  );

  const errors = checks.filter(c => !c.ok && c.level === 'error').length;
  const warnings = checks.filter(c => !c.ok && c.level === 'warn').length;
  return { targetDir: rootDir, fileCount: files.length, ok: errors === 0, errors, warnings, checks };
}

function runNegativeSelfTest() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-aci-neg-'));
  try {
    fs.writeFileSync(
      path.join(sandbox, 'login.e2e.spec.mjs'),
      [
        'export async function run(page) {',
        '  it.skip("skipped case", () => {});',
        '  const elapsedMs = 20; expect(elapsedMs).toBeLessThan(100);',
        '  await page.goto("https://example.invalid");',
        '  await page.mouse.click(420, 310);',
        '  await page.locator("div:nth-child(2) > ul > li:nth-child(3)").click();',
        '  await page.waitForTimeout(1500);',
        '}'
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'empty.e2e.spec.mjs'),
      'export async function clickOnly(page) { await page.goto("https://example.invalid"); await page.click("#go"); }\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(sandbox, 'win_native_cua.rs'),
      [
        'fn unsafe_win_cua() {',
        '  let _ = CoCreateInstance(&CUIAutomation, None, CLSCTX_INPROC_SERVER);',
        '  let _ = AttachThreadInput(cur, target, true);',
        '  let _ = SetWindowsHookExW(WH_KEYBOARD_LL, Some(proc), None, 0);',
        '}'
      ].join('\n'),
      'utf8'
    );
    const rep = auditE2eDirectory(sandbox);
    const mustFail = [
      'no-hard-sleep',
      'no-blind-coords',
      'post-state-assertions',
      'runtime-error-trap',
      'no-fragile-nth-chain',
      'no-test-cheat-or-wallclock',
      'windows-native-cua-safety'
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
    console.log('用法: node scripts/e2e-aci-audit.mjs [--root <项目或E2E目录>] [--negative-test] [--json]');
    return;
  }

  if (opts.negativeTest) {
    const neg = runNegativeSelfTest();
    if (opts.json) {
      console.log(JSON.stringify(neg, null, 2));
    } else {
      console.log('\n=== e2e-aci-audit 负向自测 ===');
      console.log(`预期拦截 (${neg.expectedFailures.length}): ${neg.expectedFailures.join(', ')}`);
      console.log(`实际拦截 (${neg.caughtFailures.length}): ${neg.caughtFailures.join(', ')}`);
      console.log(`结论: ${neg.ok ? `PASS（${neg.expectedFailures.length} 类 E2E/桌控反模式全部精准阻断）` : `FAIL（漏检: ${neg.missed.join(', ')}）`}\n`);
    }
    process.exit(neg.ok ? 0 : 1);
  }

  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) {
    const msg = `目录不存在: ${opts.root}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`[ERROR] ${msg}`);
    process.exit(1);
  }

  const report = auditE2eDirectory(opts.root);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n=== computer-use-and-e2e 静态审计 ===\n目标目录: ${report.targetDir}（扫描脚本 ${report.fileCount} 份）\n`);
    for (const c of report.checks) {
      const mark = c.ok ? '[OK]' : (c.level === 'error' ? '[FAIL]' : '[WARN]');
      console.log(`${mark} ${c.name}: ${c.detail}`);
    }
    console.log(`\n汇总: 错误 ${report.errors} · 告警 ${report.warnings} · 结论 ${report.ok ? 'PASS' : 'BLOCKED'}\n`);
  }
  process.exit(report.ok ? 0 : 1);
}

main();
