#!/usr/bin/env node
/**
 * 检查更新并同步 maple-skills 插件与跨宿主零拷贝投影（零 npm 依赖 ESM，Node >= 18）
 * 遵循 R7：TTY 下展示当前 → 最新版本与同步计划确认；--check-only / --json / 非 TTY 返回纯 JSON。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  listSupportedAgentIds,
  readSkillsLock,
  resolveCanonicalSkillsDir,
  resolveTargetSpecs,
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
    mode: 'auto',
    checkOnly: false,
    yes: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--check-only') opts.checkOnly = true;
    else if (a === '--yes' || a === '-y') opts.yes = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--mode' && argv[i + 1]) opts.mode = String(argv[++i]).trim().toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).trim().toLowerCase();
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i]);
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length));
  }
  return opts;
}

function readInstalledHostVersion(homeDir, canonicalDir) {
  const lock = readSkillsLock(canonicalDir);
  if (lock?.packageVersion) return lock.packageVersion;
  const p = path.join(homeDir, '.gemini', 'config', 'plugins', 'maple-skills', 'plugin.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')).version || null;
  } catch {
    return null;
  }
}

async function fetchLatestNpmVersion(pkgName) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(pkgName)}/latest`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.version === 'string' ? data.version : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function runUpdate(argv = process.argv.slice(2), { session: externalSession, homeDir = os.homedir(), fetchLatest = true } = {}) {
  const opts = parseArgs(argv);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const canonicalDir = resolveCanonicalSkillsDir(homeDir, catalog.globalLinkTargetDir);

  if (opts.help) {
    console.log(
      `用法: maple-skills update [--target detected|all|<agent,...>] [--mode auto|link|hardlink|copy] [--check-only] [--yes] [--json]\n` +
        `支持宿主 (${listSupportedAgentIds().length}): ${listSupportedAgentIds().join(', ')}`,
    );
    return { ok: true, help: true };
  }

  const resolved = resolveTargetSpecs(opts.targets, homeDir);
  if (!resolved.ok) {
    const err = `未知目标宿主: ${resolved.unknown.join(', ')}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
    else console.error(`[ERROR] ${err}`);
    process.exitCode = 1;
    return { ok: false, error: err };
  }
  const targetIds = resolved.specs.map((s) => s.id);

  const installedHostVersion = readInstalledHostVersion(homeDir, canonicalDir);
  const latestRegistryVersion = fetchLatest ? await fetchLatestNpmVersion(pkg.name) : null;
  const hostNeedsSync = installedHostVersion !== pkg.version;
  const report = {
    ok: true,
    package: pkg.name,
    packageVersion: pkg.version,
    installedHostVersion,
    latestRegistryVersion,
    hostNeedsSync,
    mode: opts.mode,
    targets: targetIds,
    checkOnly: opts.checkOnly,
  };

  const interactive = isInteractiveTty() && !opts.json && !opts.yes && !opts.checkOnly;
  if (opts.checkOnly || opts.json || (!opts.yes && !interactive)) {
    console.log(JSON.stringify(report, null, 2));
    return report;
  }

  const styler = createStyler();
  const ownsSession = interactive && !externalSession;
  const session = interactive ? (externalSession || createPromptSession()) : null;

  try {
    if (interactive) {
      process.stdout.write(renderBrandBanner(pkg, { subtitle: '检查更新与全宿主零拷贝同步', styler }));
      console.log(renderStepHeading(1, 2, '版本比对结果', styler));
      console.log(`  本地包版本   v${pkg.version}`);
      console.log(`  宿主已装版本 ${installedHostVersion ? `v${installedHostVersion}` : '未安装'}`);
      console.log(`  npm 最新版本 ${latestRegistryVersion ? `v${latestRegistryVersion}` : '离线/暂不可达'}`);
      if (latestRegistryVersion && latestRegistryVersion !== pkg.version) {
        console.log(`  提示: 可先升级 npm 包 -> npm install -g ${pkg.name}@latest`);
      }
      const proceed = await askConfirm(session, {
        title: `是否将当前包 v${pkg.version} 零拷贝同步到宿主 (${targetIds.join(', ')})？（失败可重跑恢复，不删自定义技能）`,
        defaultValue: hostNeedsSync,
      });
      if (!proceed) {
        console.log('\n  已跳过同步。\n');
        return { ...report, updated: false, cancelled: true };
      }
    }

    const args = [path.join(__dirname, 'install-plugin.mjs'), '--mode', opts.mode];
    for (const t of targetIds) args.push('--target', t);
    if (interactive) console.log(renderStepHeading(2, 2, '同步 Canonical Store 并零拷贝投影到宿主目录', styler));
    execFileSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', shell: false });
    if (interactive) process.stdout.write(renderBrandFooter(pkg, { styler }));
    return { ...report, updated: true };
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
  runUpdate().catch((err) => {
    console.error(`[ERROR] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
