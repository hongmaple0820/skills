#!/usr/bin/env node
/**
 * 卸载 maple-skills 插件与宿主技能投影（支持 24 宿主 + .maple-skills.lock.json 归属追踪，零 npm 依赖 ESM）
 *
 * 安全契约（R7）：
 *   - 默认预览清单与保留的个人自定义目录；
 *   - 仅移除 maple-skills 自己管理的插件目录与锁文件/目录登记的注册 Skill 子目录，绝不碰用户自定义技能；
 *   - 对 Junction / Symlink 绝不递归删除，避免误伤 Canonical Store；
 *   - 非 TTY 下使用 --purge-data 必须显式附带 --yes，否则退出码 1 拒绝执行；
 *   - --dry-run 只预览不删盘，--json 输出纯 JSON。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  getSkillsLockPath,
  listSupportedAgentIds,
  readSkillsLock,
  removeEntrySafely,
  resolveCanonicalSkillsDir,
  resolveTargetPath,
  resolveTargetSkillsRoot,
  resolveTargetSpecs,
  writeSkillsLock,
} from './lib/agent-matrix.mjs';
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
    homeDir: '',
    canonicalDir: '',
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
    else if (a === '--home' && argv[i + 1]) opts.homeDir = path.resolve(argv[++i]);
    else if (a.startsWith('--home=')) opts.homeDir = path.resolve(a.slice('--home='.length));
    else if (a === '--canonical-dir' && argv[i + 1]) opts.canonicalDir = argv[++i];
    else if (a.startsWith('--canonical-dir=')) opts.canonicalDir = a.slice('--canonical-dir='.length);
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i]);
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length));
  }
  return opts;
}

function pathExistsOrLink(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

export function buildUninstallPlan({ targets = [], homeDir = os.homedir(), canonicalDir: customCanonicalDir = '', catalog }) {
  const canonicalDir = resolveCanonicalSkillsDir(homeDir, customCanonicalDir || catalog.globalLinkTargetDir);
  const lock = readSkillsLock(canonicalDir);

  let effectiveRawTargets = targets;
  if (effectiveRawTargets.length === 0 && lock?.targets && Object.keys(lock.targets).length > 0) {
    effectiveRawTargets = Object.keys(lock.targets);
  }
  const resolved = resolveTargetSpecs(effectiveRawTargets, homeDir);
  if (!resolved.ok) {
    return { ok: false, unknown: resolved.unknown, targets: [], removePaths: [], preservedPaths: [], canonicalDir, distDir: path.join(ROOT, 'dist', 'maple-skills') };
  }

  const ownedSkillIds = [
    ...new Set([
      ...(catalog.skills || []).map((s) => s.id),
      ...Object.keys(lock?.skills || {}),
    ]),
  ];

  const removePaths = [];
  const preservedPaths = [];
  const seenRemove = new Set();

  // 先移除宿主投影（Tier 1 / Tier 2 / plugin-bundle），最后才处理 Canonical Store（防止先删源导致判断混淆）
  const orderedSpecs = [
    ...resolved.specs.filter((s) => s.id !== 'agents'),
    ...resolved.specs.filter((s) => s.id === 'agents'),
  ];

  for (const spec of orderedSpecs) {
    if (spec.id === 'agents') {
      for (const id of ownedSkillIds) {
        const dst = path.join(canonicalDir, id);
        if (!seenRemove.has(dst)) {
          seenRemove.add(dst);
          removePaths.push({ target: 'agents', id, path: dst, exists: pathExistsOrLink(dst) });
        }
      }
      preservedPaths.push(canonicalDir);
      continue;
    }

    if (spec.tier === 0) {
      // Tier 0 宿主直读 Canonical Store，无独立投影文件需要删除
      preservedPaths.push(canonicalDir);
      continue;
    }

    if (spec.kind === 'plugin-bundle') {
      const dst = resolveTargetPath(spec, homeDir);
      if (!seenRemove.has(dst)) {
        seenRemove.add(dst);
        removePaths.push({ target: spec.id, path: dst, exists: pathExistsOrLink(dst) });
      }
      preservedPaths.push(path.dirname(dst));
      continue;
    }

    const baseDir = resolveTargetSkillsRoot(spec, homeDir);
    for (const id of ownedSkillIds) {
      const dst = path.join(baseDir, id);
      if (!seenRemove.has(dst)) {
        seenRemove.add(dst);
        removePaths.push({ target: spec.id, id, path: dst, exists: pathExistsOrLink(dst) });
      }
    }
    preservedPaths.push(baseDir);
  }

  return {
    ok: true,
    targets: orderedSpecs.map((s) => s.id),
    canonicalDir,
    lockPath: getSkillsLockPath(canonicalDir),
    removePaths,
    preservedPaths: [...new Set(preservedPaths)],
    distDir: path.join(ROOT, 'dist', 'maple-skills'),
  };
}

export async function runUninstall(argv = process.argv.slice(2), { session: externalSession, homeDir: overrideHomeDir } = {}) {
  const opts = parseArgs(argv);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const homeDir = overrideHomeDir || opts.homeDir || os.homedir();

  if (opts.help) {
    console.log(
      `用法: maple-skills uninstall [--target detected|all|<agent,...>] [--dry-run] [--purge-data] [--yes] [--json]\n` +
        `支持宿主 (${listSupportedAgentIds().length}): ${listSupportedAgentIds().join(', ')}`,
    );
    return { ok: true, help: true };
  }

  const plan = buildUninstallPlan({ targets: opts.targets, homeDir, canonicalDir: opts.canonicalDir, catalog });
  if (!plan.ok) {
    const err = `未知目标宿主: ${plan.unknown.join(', ')}（支持 detected / all / ${listSupportedAgentIds().join(' / ')}）`;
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
      console.log('  保留的用户/宿主父目录（用户自定义技能不受影响）:');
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
      const action = removeEntrySafely(item.path);
      if (action !== 'missing') removed.push(item.path);
    }

    // 更新或清理 .maple-skills.lock.json
    const lock = readSkillsLock(plan.canonicalDir);
    if (lock) {
      if (plan.targets.includes('agents')) {
        removeEntrySafely(plan.lockPath);
      } else {
        const remainingTargets = { ...(lock.targets || {}) };
        for (const t of plan.targets) delete remainingTargets[t];
        writeSkillsLock(plan.canonicalDir, {
          packageVersion: lock.packageVersion || pkg.version,
          skills: lock.skills || {},
          targets: remainingTargets,
        });
      }
    }

    if (purgeConfirmed && removeEntrySafely(plan.distDir) !== 'missing') {
      removed.push(plan.distDir);
    }

    const out = {
      ok: true,
      dryRun: false,
      executed: true,
      targets: plan.targets,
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
