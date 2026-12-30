#!/usr/bin/env node
/**
 * @hongmaple0820/maple-skills CLI (zero npm deps ESM, Node >= 18)
 * 遵循 R7：TTY 无参数进入带品牌横幅的交互式菜单；非 TTY / --json 保持纯净机器可读输出。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  AGENT_MATRIX,
  detectInstalledAgents,
  resolveCanonicalSkillsDir,
} from '../scripts/lib/agent-matrix.mjs';
import {
  askSelect,
  cancellationMessage,
  createPromptSession,
  createStyler,
  isCliCancelledError,
  isInteractiveTty,
  renderBrandBanner,
  renderBrandFooter,
  renderStepHeading,
} from '../scripts/lib/cli-ux.mjs';
import { runUpdate } from '../scripts/update-plugin.mjs';
import { runUninstall } from '../scripts/uninstall-plugin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

const COMMANDS = ['install', 'update', 'uninstall', 'relink', 'discover', 'health', 'curate', 'list', 'doctor'];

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

function printHelp(pkg, argv) {
  if (shouldShowBanner(argv)) {
    process.stdout.write(renderBrandBanner(pkg));
  }
  console.log('用法: maple-skills [command] [options]');
  console.log('');
  console.log('可用命令:');
  console.log('  (无参数)    在交互式终端进入安装 / 更新 / 自愈 / 卸载向导菜单');
  console.log(`  install     同步 Canonical Store 并零拷贝投影至已探测/指定的 ${AGENT_MATRIX.length} 个 AI 宿主`);
  console.log('  relink      从 ~/.agents/skills 幂等自愈并补齐所有宿主缺失或漂移的技能链接');
  console.log('  update      检查当前/最新/宿主版本并同步插件 (--check-only | --yes | --json)');
  console.log('  uninstall   安全预览并卸载已安装的 maple-skills (--dry-run | --purge-data | --yes)');
  console.log('  discover    核验跨宿主插件可发现性、投影层级与版本一致性');
  console.log('  health      运行 Skills 仓库健康门禁与两层 Eval');
  console.log('  curate      管理并精简全局 ~/.agents/skills 上下文预算');
  console.log('  list        列出全部已收录技能目录 (--json)');
  console.log('  doctor      诊断当前 Node 版本、ABI、Canonical Store 与已探测宿主 (--json)');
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
  const homeDir = os.homedir();
  const canonicalDir = resolveCanonicalSkillsDir(homeDir, catalog.globalLinkTargetDir);
  const detectedAgents = detectInstalledAgents(homeDir).map((s) => s.id);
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
    canonicalDir,
    supportedAgentsCount: AGENT_MATRIX.length,
    detectedAgents,
  };
  if (!ok && nodeOk === false) {
    report.fix = `请升级 Node.js 至 ${pkg.engines?.node || '>=18'} 后重试`;
  }
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Node: v${report.node} (要求 ${report.requiredNode}, ABI ${report.abi}, ${report.platform}/${report.arch})`);
    console.log(`Skills: ${report.skillsCount} 项 (${missingDirs.length === 0 ? '完整' : `缺失 ${report.missingSkills.join(', ')}`})`);
    console.log(`Canonical Store: ${canonicalDir}`);
    console.log(`Agents: 支持 ${AGENT_MATRIX.length} 宿主 · 本机已探测 ${detectedAgents.length} (${detectedAgents.join(', ') || '无'})`);
    if (report.fix) console.error(`[FAIL] ${report.fix}`);
  }
  process.exit(ok ? 0 : 1);
}

async function runInteractiveHub(pkg) {
  const styler = createStyler();
  const session = createPromptSession();
  try {
    process.stdout.write(renderBrandBanner(pkg, { styler }));
    for (;;) {
      const action = await askSelect(session, {
        title: '请选择要执行的操作：',
        defaultValue: 'exit',
        choices: [
          { value: 'install', label: '自动探测并零拷贝安装到已装宿主', hint: `支持 ${AGENT_MATRIX.length} 个 AI 宿主（Tier 0/1/2 零拷贝）` },
          { value: 'relink', label: '自愈 / 补齐全部宿主技能链接', hint: '从 ~/.agents/skills 幂等修复缺失或漂移投影' },
          { value: 'update', label: '检查更新并同步', hint: '对比本地/宿主/npm 版本' },
          { value: 'doctor', label: '环境体检与全宿主发现', hint: 'Node/ABI + Canonical Store + 跨宿主状态' },
          { value: 'curate', label: '整理全局重复技能', hint: '预览并瘦身 ~/.agents/skills' },
          { value: 'uninstall', label: '安全卸载插件', hint: '默认保留自定义技能目录' },
          { value: 'exit', label: '退出', hint: '不改动任何文件' },
        ],
      });
      if (action === 'exit') break;
      if (action === 'install') {
        forwardToScript('scripts/install-plugin.mjs', ['--target', 'detected']);
      } else if (action === 'relink') {
        forwardToScript('scripts/relink-skills.mjs', ['--target', 'detected']);
      } else if (action === 'update') {
        await runUpdate([], { session });
      } else if (action === 'doctor') {
        console.log(renderStepHeading(1, 2, '检查运行时与插件完整度', styler));
        try {
          execFileSync(process.execPath, [__filename, 'doctor'], { cwd: PKG_ROOT, stdio: 'inherit', shell: false });
        } catch { /* reported by doctor */ }
        console.log(renderStepHeading(2, 2, '核验跨宿主发现状态', styler));
        forwardToScript('scripts/skills-discover.mjs', ['--json']);
      } else if (action === 'curate') {
        forwardToScript('scripts/curate-global-skills.mjs', ['--preset', 'all']);
      } else if (action === 'uninstall') {
        await runUninstall([], { session });
      }
    }
    process.stdout.write(renderBrandFooter(pkg, { styler }));
  } catch (err) {
    if (isCliCancelledError(err)) {
      process.stdout.write(cancellationMessage());
      process.exit(130);
    }
    throw err;
  } finally {
    session.close();
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const pkg = readPackageMeta();
  const cmd = argv[0] || '';
  const rest = argv.slice(1);
  const asJson = argv.includes('--json');

  if (cmd === '--version' || cmd === '-v') {
    console.log(pkg.version);
    return;
  }
  if (!cmd && isInteractiveTty() && !asJson && !argv.includes('--yes')) {
    await runInteractiveHub(pkg);
    return;
  }
  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp(pkg, argv);
    return;
  }
  if (cmd === 'install') return forwardToScript('scripts/install-plugin.mjs', rest);
  if (cmd === 'relink') return forwardToScript('scripts/relink-skills.mjs', rest);
  if (cmd === 'update') {
    await runUpdate(rest);
    return;
  }
  if (cmd === 'uninstall') {
    await runUninstall(rest);
    return;
  }
  if (cmd === 'discover') return forwardToScript('scripts/skills-discover.mjs', rest);
  if (cmd === 'health') return forwardToScript('scripts/skills-health.mjs', rest);
  if (cmd === 'curate') return forwardToScript('scripts/curate-global-skills.mjs', rest);
  if (cmd === 'list') return runList(asJson);
  if (cmd === 'doctor') return runDoctor(pkg, asJson);

  if (asJson) {
    console.log(JSON.stringify({ ok: false, error: `未知命令: ${cmd}`, commands: COMMANDS }));
  } else {
    console.error(`[ERROR] 未知命令 "${cmd}"。可用命令: ${COMMANDS.join(' | ')}`);
  }
  process.exit(1);
}

main().catch((err) => {
  console.error(`[ERROR] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
