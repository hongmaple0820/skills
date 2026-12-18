#!/usr/bin/env node
/**
 * @hongmaple0820/maple-skills CLI (zero npm deps ESM, Node >= 18)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

function readPackageMeta() {
  return JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
}

function parseMinMajor(engineRange) {
  const m = /(\d+)/.exec(String(engineRange || '>=18'));
  return m ? Number(m[1]) : 18;
}

function shouldShowBanner(argv) {
  if (!process.stdout.isTTY) return false;
  if (argv.includes('--json') || argv.includes('--yes')) return false;
  return true;
}

function renderBrandBanner(pkg) {
  const plain = Boolean(process.env.NO_COLOR || process.env.TERM === 'dumb');
  const title = `Maple Skills CLI v${pkg.version} (@hongmaple0820/maple-skills)`;
  const lines = [
    plain ? `=== ${title} ===` : `\x1b[1m${title}\x1b[0m`,
    '作者: 鸿枫 / hongmaple | 作者官网: https://scale-os.hongmaple.top/',
    `项目官网: ${pkg.homepage || 'https://hongmaple0820.github.io/skills/'} | 协议: Maple Skills Community License v2.0`,
    '',
  ];
  return lines.join('\n');
}

function printHelp(pkg, argv) {
  if (shouldShowBanner(argv)) {
    process.stdout.write(renderBrandBanner(pkg));
  }
  console.log('用法: maple-skills <command> [options]');
  console.log('');
  console.log('可用命令:');
  console.log('  install     打包并安装 plugin 至 Antigravity / Claude Code');
  console.log('  discover    核验跨宿主插件可发现性与版本一致性');
  console.log('  health      运行 Skills 仓库健康门禁与两层 Eval');
  console.log('  curate      管理并精简全局 ~/.agents/skills 上下文预算');
  console.log('  list        列出全部已收录技能目录 (--json)');
  console.log('  doctor      诊断当前 Node 版本、ABI 与插件目录完整度 (--json)');
  console.log('');
  console.log('选项: --version | --help | --json');
}

function forwardToScript(relScript, args) {
  const scriptPath = path.join(PKG_ROOT, relScript);
  try {
    execFileSync(process.execPath, [scriptPath, ...args], {
      cwd: PKG_ROOT,
      stdio: 'inherit',
      shell: false,
    });
  } catch (err) {
    process.exit(typeof err?.status === 'number' ? err.status : 1);
  }
}

function runList(asJson) {
  const catalog = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'skills-catalog.json'), 'utf8'));
  const skills = (catalog.skills || []).map((s) => ({
    id: s.id,
    version: s.version,
    category: s.category,
    title: s.title,
  }));
  if (asJson) {
    console.log(JSON.stringify({ ok: true, count: skills.length, skills }, null, 2));
    return;
  }
  for (const s of skills) {
    console.log(`- ${s.id} (v${s.version}) [${s.category}]: ${s.title}`);
  }
}

function runDoctor(pkg, asJson) {
  const minMajor = parseMinMajor(pkg.engines?.node);
  const currentMajor = Number(String(process.versions.node).split('.')[0] || 0);
  const nodeOk = currentMajor >= minMajor;
  const catalog = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'skills-catalog.json'), 'utf8'));
  const activeSkills = (catalog.skills || []).filter((s) => s.status === 'active');
  const missingDirs = activeSkills.filter(
    (s) => !fs.existsSync(path.join(PKG_ROOT, 'skills', s.id, 'SKILL.md')),
  );
  const ok = nodeOk && missingDirs.length === 0;
  const report = {
    ok,
    package: pkg.name,
    version: pkg.version,
    node: process.versions.node,
    requiredNode: pkg.engines?.node || '>=18',
    abi: process.versions.modules,
    platform: process.platform,
    arch: process.arch,
    skillsCount: activeSkills.length,
    missingSkills: missingDirs.map((s) => s.id),
  };
  if (!ok && nodeOk === false) {
    report.fix = `请升级 Node.js 至 ${pkg.engines?.node || '>=18'} 后重试`;
  }
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Node: v${report.node} (要求 ${report.requiredNode}, ABI ${report.abi}, ${report.platform}/${report.arch})`);
    console.log(`Skills: ${report.skillsCount} 项 (${missingDirs.length === 0 ? '完整' : `缺失 ${report.missingSkills.join(', ')}`})`);
    if (report.fix) console.error(`[FAIL] ${report.fix}`);
  }
  process.exit(ok ? 0 : 1);
}

function main() {
  const argv = process.argv.slice(2);
  const pkg = readPackageMeta();
  const cmd = argv[0] || '';
  const rest = argv.slice(1);
  const asJson = argv.includes('--json');

  if (cmd === '--version' || cmd === '-v') {
    console.log(pkg.version);
    return;
  }
  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp(pkg, argv);
    return;
  }
  if (cmd === 'install') return forwardToScript('scripts/install-plugin.mjs', rest);
  if (cmd === 'discover') return forwardToScript('scripts/skills-discover.mjs', rest);
  if (cmd === 'health') return forwardToScript('scripts/skills-health.mjs', rest);
  if (cmd === 'curate') return forwardToScript('scripts/curate-global-skills.mjs', rest);
  if (cmd === 'list') return runList(asJson);
  if (cmd === 'doctor') return runDoctor(pkg, asJson);

  if (asJson) {
    console.log(JSON.stringify({ ok: false, error: `未知命令: ${cmd}`, commands: ['install', 'discover', 'health', 'curate', 'list', 'doctor'] }));
  } else {
    console.error(`[ERROR] 未知命令 "${cmd}"。可用命令: install | discover | health | curate | list | doctor`);
  }
  process.exit(1);
}

main();
