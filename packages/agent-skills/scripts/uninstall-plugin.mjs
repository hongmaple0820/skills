#!/usr/bin/env node
/**
 * 卸载 maple-skills 插件与宿主技能目录（零 npm 依赖 ESM，Node >= 18）
 *
 * 安全契约（R7）：
 *   - 默认预览清单与保留的个人自定义目录；
 *   - 仅移除 maple-skills 自己管理的插件目录与 10 个注册 Skill 子目录；
 *   - 非 TTY 下使用 --purge-data 必须显式附带 --yes，否则退出码 1 拒绝执行；
 *   - --dry-run 只预览不删盘，--json 输出纯 JSON。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  askConfirm,
  cancellationMessage,
  createPromptSession,
  createStyler,
  isCliCancelledError,
  isInteractiveTty,
  renderBrandBanner,
  renderBrandFooter,
  renderStepHeading,
} from './lib/cli-ux.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    targets: [],
    dryRun: false,
    yes: false,
    purgeData: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--yes' || a === '-y') opts.yes = true;
    else if (a === '--purge-data') opts.purgeData = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i].toLowerCase());
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length).toLowerCase());
  }
  if (opts.targets.length === 0) opts.targets = ['antigravity', 'claude'];
  return opts;
}

function removeEntrySafely(targetPath) {
  let st = null;
  try { st = fs.lstatSync(targetPath); } catch { return false; }
  if (st.isSymbolicLink()) {
    try { fs.rmdirSync(targetPath); } catch { fs.unlinkSync(targetPath); }
    return true;
  }
  fs.rmSync(targetPath, { recursive: true, force: true });
  return true;
}

export function buildUninstallPlan({ targets, homeDir = os.homedir(), catalog }) {
  const skillIds = (catalog.skills || []).map((s) => s.id);
  const removePaths = [];
  const preservedPaths = [];

  for (const target of targets) {
    if (target === 'antigravity') {
      const dst = path.join(homeDir, '.gemini', 'config', 'plugins', 'maple-skills');
      removePaths.push({ target, path: dst, exists: fs.existsSync(dst) });
      preservedPaths.push(path.join(homeDir, '.gemini', 'config', 'plugins'));
    } else if (target === 'claude' || target === 'agents') {
      const baseDir = target === 'claude' ? path.join(homeDir, '.claude', 'skills') : path.join(homeDir, '.agents', 'skills');
      for (const id of skillIds) {
        const dst = path.join(baseDir, id);
        removePaths.push({ target, id, path: dst, exists: fs.existsSync(dst) });
      }
      preservedPaths.push(baseDir);
    }
  }

  return {
    targets,
    removePaths,
    preservedPaths: [...new Set(preservedPaths)],
    distDir: path.join(ROOT, 'dist', 'maple-skills'),
  };
}

export async function runUninstall(argv = process.argv.slice(2), { session: externalSession, homeDir } = {}) {
  const opts = parseArgs(argv);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));

  if (opts.help) {
    console.log('用法: maple-skills uninstall [--target antigravity|claude|agents] [--dry-run] [--purge-data] [--yes] [--json]');
    return { ok: true, help: true };
  }

  const validTargets = new Set(['antigravity', 'claude', 'agents']);
  const bad = opts.targets.filter((t) => !validTargets.has(t));
  if (bad.length > 0) {
    const err = `未知目标宿主: ${bad.join(', ')}（支持 antigravity / claude / agents）`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
    else console.error(`[ERROR] ${err}`);
    process.exitCode = 1;
    return { ok: false, error: err };
  }

  const interactive = isInteractiveTty() && !opts.json && !opts.yes && !opts.dryRun;
  if (opts.purgeData && !opts.yes && !interactive) {
    const err = '非交互模式下使用 --purge-data 必须显式传入 --yes 确认。';
    if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
    else console.error(`[ERROR] ${err}`);
    process.exitCode = 1;
    return { ok: false, error: err };
  }

  const plan = buildUninstallPlan({ targets: opts.targets, homeDir, catalog });
  const existingTargets = plan.removePaths.filter((item) => item.exists);

  if (opts.dryRun || (!opts.yes && !interactive)) {
    const report = {
      ok: true,
      dryRun: true,
      executed: false,
      targets: plan.targets,
      wouldRemove: existingTargets.map((x) => x.path),
      preserved: plan.preservedPaths,
      hint: opts.dryRun ? '预览模式未删除任何文件。' : '非交互模式默认只预览；如需执行请显式传入 --yes。',
    };
    if (opts.json || !process.stdout.isTTY) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const styler = createStyler();
      process.stdout.write(renderBrandBanner(pkg, { subtitle: '卸载预览（未删除任何文件）', styler }));
      console.log(`  将移除 (${report.wouldRemove.length} 项):`);
      for (const p of report.wouldRemove) console.log(`    - ${p}`);
      console.log('  保留的用户/宿主父目录:');
      for (const p of report.preserved) console.log(`    + ${p}`);
      process.stdout.write(renderBrandFooter(pkg, { styler }));
    }
    return report;
  }

  const styler = createStyler();
  const ownsSession = interactive && !externalSession;
  const session = interactive ? (externalSession || createPromptSession()) : null;
  let purgeConfirmed = opts.purgeData;

  try {
    if (interactive && !opts.json) {
      process.stdout.write(renderBrandBanner(pkg, { subtitle: '安全卸载向导（默认保留用户自定义技能）', styler }));
      console.log(renderStepHeading(1, 2, '预览将要移除与保留的目录', styler));
      console.log(`  将移除 (${existingTargets.length} 项):`);
      for (const item of existingTargets) console.log(`    - ${item.path}`);
      if (existingTargets.length === 0) console.log('    （目标宿主未检测到已安装的 maple-skills 文件）');
      console.log('  默认保留的宿主目录（自定义技能不受影响）:');
      for (const p of plan.preservedPaths) console.log(`    + ${p}`);

      const proceed = await askConfirm(session, { title: '确认卸载上述 maple-skills 文件？', defaultValue: false });
      if (!proceed) {
        console.log('\n  已取消卸载，未做任何改动。\n');
        return { ok: true, cancelled: true, executed: false };
      }
      if (opts.purgeData || fs.existsSync(plan.distDir)) {
        purgeConfirmed = await askConfirm(session, { title: '是否一并清理包内构建缓存 dist/maple-skills？', defaultValue: false });
      }
    }

    const removed = [];
    for (const item of existingTargets) {
      if (removeEntrySafely(item.path)) removed.push(item.path);
    }
    if (purgeConfirmed && removeEntrySafely(plan.distDir)) {
      removed.push(plan.distDir);
    }

    const out = {
      ok: true,
      dryRun: false,
      executed: true,
      removed,
      preserved: plan.preservedPaths,
      purgedDist: Boolean(purgeConfirmed),
    };
    if (opts.json) {
      console.log(JSON.stringify(out, null, 2));
    } else {
      console.log(renderStepHeading(2, 2, '卸载完成', styler));
      console.log(`  ✓ 已移除 ${removed.length} 项；自定义技能与父目录均已完整保留。`);
      process.stdout.write(renderBrandFooter(pkg, { styler }));
    }
    return out;
  } catch (err) {
    if (isCliCancelledError(err)) {
      process.stdout.write(cancellationMessage());
      process.exitCode = 130;
      return { ok: false, interrupted: true };
    }
    throw err;
  } finally {
    if (ownsSession && session) session.close();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runUninstall().catch((err) => {
    console.error(`[ERROR] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
