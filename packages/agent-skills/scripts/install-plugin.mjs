#!/usr/bin/env node
/**
 * 打包并安装 maple-skills 插件与技能到 24 个 AI Agent 宿主（零 npm 依赖 ESM，Node >= 18）
 *
 * 默认采用「Canonical Store (~/.agents/skills) + 能力感知零拷贝物化器」：
 *   - Tier 0 (Codex / OpenCode / Amp / Goose / Zed): 零链接直读 Canonical Store
 *   - Tier 1 (Antigravity / Cursor / Windsurf / Gemini / Qwen / ZCode / Orca / WorkBuddy 等): NTFS Junction / POSIX Symlink
 *   - Tier 2 (Windows Claude Code): 真实目录 + 同卷 Hardlink-Tree（规避 #68318 斜杠菜单bug，额外磁盘占用 0 B）
 *
 * 用法：
 *   node scripts/install-plugin.mjs                                        # 自动探测本机宿主并零拷贝投影
 *   node scripts/install-plugin.mjs --target detected                      # 同上（显式）
 *   node scripts/install-plugin.mjs --target all                           # 投影至全部 24 个宿主
 *   node scripts/install-plugin.mjs --target antigravity --target claude   # 指定宿主（支持逗号分隔与别名）
 *   node scripts/install-plugin.mjs --mode auto|link|hardlink|copy         # 显式指定物化策略（默认 auto）
 *   node scripts/install-plugin.mjs --check --json                         # 仅预演不写盘
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  copyDirFiltered,
  listSupportedAgentIds,
  projectSkillToHost,
  readSkillsLock,
  removeEntrySafely,
  resolveCanonicalSkillsDir,
  resolveTargetPath,
  resolveTargetSkillsRoot,
  resolveTargetSpecs,
  syncCanonicalSkill,
  VALID_MATERIALIZE_MODES,
  writeSkillsLock,
} from './lib/agent-matrix.mjs';
import { createStyler, renderBrandFooter, renderStepHeading } from './lib/cli-ux.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

export function parseArgs(argv) {
  const opts = {
    targets: [],
    mode: 'auto',
    homeDir: '',
    canonicalDir: '',
    check: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--link') opts.mode = 'link';
    else if (a === '--copy') opts.mode = 'copy';
    else if (a === '--hardlink') opts.mode = 'hardlink';
    else if (a === '--check' || a === '--dry-run') opts.check = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--mode' && argv[i + 1]) opts.mode = String(argv[++i]).trim().toLowerCase();
    else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length).trim().toLowerCase();
    else if (a === '--home' && argv[i + 1]) opts.homeDir = path.resolve(argv[++i]);
    else if (a.startsWith('--home=')) opts.homeDir = path.resolve(a.slice('--home='.length));
    else if (a === '--canonical-dir' && argv[i + 1]) opts.canonicalDir = argv[++i];
    else if (a.startsWith('--canonical-dir=')) opts.canonicalDir = a.slice('--canonical-dir='.length);
    else if (a === '--target' && argv[i + 1]) opts.targets.push(argv[++i]);
    else if (a.startsWith('--target=')) opts.targets.push(a.slice('--target='.length));
  }
  return opts;
}

function stagePluginShellFiles(srcRoot, dstDir) {
  fs.mkdirSync(path.join(dstDir, '.claude-plugin'), { recursive: true });
  fs.mkdirSync(path.join(dstDir, '.codex-plugin'), { recursive: true });
  fs.mkdirSync(path.join(dstDir, 'skills'), { recursive: true });
  fs.copyFileSync(path.join(srcRoot, 'plugin.json'), path.join(dstDir, 'plugin.json'));
  fs.copyFileSync(path.join(srcRoot, '.claude-plugin', 'plugin.json'), path.join(dstDir, '.claude-plugin', 'plugin.json'));
  if (fs.existsSync(path.join(srcRoot, '.codex-plugin', 'plugin.json'))) {
    fs.copyFileSync(path.join(srcRoot, '.codex-plugin', 'plugin.json'), path.join(dstDir, '.codex-plugin', 'plugin.json'));
  }
  if (fs.existsSync(path.join(srcRoot, 'LICENSE'))) {
    fs.copyFileSync(path.join(srcRoot, 'LICENSE'), path.join(dstDir, 'LICENSE'));
  }
  for (const docFile of ['README.md', 'README.zh-CN.md', 'SKILLS_INDEX.md']) {
    if (fs.existsSync(path.join(srcRoot, docFile))) {
      fs.copyFileSync(path.join(srcRoot, docFile), path.join(dstDir, docFile));
    }
  }
  if (fs.existsSync(path.join(srcRoot, 'assets'))) {
    copyDirFiltered(path.join(srcRoot, 'assets'), path.join(dstDir, 'assets'), { excludeFixtures: false });
  }
}

function buildPluginDist(catalog, dryCheck) {
  const distDir = path.join(ROOT, 'dist', 'maple-skills');
  const skills = (catalog.skills || []).filter((s) => s.status === 'active');
  if (!dryCheck) {
    removeEntrySafely(distDir);
    stagePluginShellFiles(ROOT, distDir);
    for (const s of skills) {
      const srcSkill = path.join(ROOT, 'skills', s.id);
      if (!fs.existsSync(srcSkill)) continue;
      copyDirFiltered(srcSkill, path.join(distDir, 'skills', s.id), { excludeFixtures: true });
    }
  }
  return { distDir, skillIds: skills.map((s) => s.id) };
}

export function runInstallPlugin(
  argv = process.argv.slice(2),
  { homeDir: overrideHomeDir, platform = process.platform, linkImpl, symlinkImpl, silent = false } = {},
) {
  const opts = parseArgs(argv);
  if (opts.help) {
    if (!silent) {
      console.log(
        `用法: node scripts/install-plugin.mjs [--target detected|all|<agent,...>] [--mode auto|link|hardlink|copy] [--check] [--json]\n` +
          `支持宿主 (${listSupportedAgentIds().length}): ${listSupportedAgentIds().join(', ')}`,
      );
    }
    return { ok: true, help: true };
  }

  if (!VALID_MATERIALIZE_MODES.includes(opts.mode)) {
    const err = `无效 --mode "${opts.mode}"（支持: ${VALID_MATERIALIZE_MODES.join(' | ')}）`;
    if (!silent) {
      if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
      else console.error(`[ERROR] ${err}`);
    }
    return { ok: false, error: err };
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-catalog.json'), 'utf8'));
  const home = overrideHomeDir || opts.homeDir || os.homedir();
  const canonicalDir = resolveCanonicalSkillsDir(home, opts.canonicalDir || catalog.globalLinkTargetDir);

  const resolved = resolveTargetSpecs(opts.targets, home);
  if (!resolved.ok) {
    const err = `未知目标宿主: ${resolved.unknown.join(', ')}（支持 detected / all / ${listSupportedAgentIds().join(' / ')}）`;
    if (!silent) {
      if (opts.json) console.log(JSON.stringify({ ok: false, error: err, supported: listSupportedAgentIds() }));
      else console.error(`[ERROR] ${err}`);
    }
    return { ok: false, error: err };
  }

  const activeSkills = (catalog.skills || []).filter((s) => s.status === 'active');
  const skillIds = activeSkills.map((s) => s.id);
  const needsPluginBundle = resolved.specs.some((s) => s.kind === 'plugin-bundle');
  const buildInfo = needsPluginBundle
    ? buildPluginDist(catalog, opts.check)
    : { distDir: path.join(ROOT, 'dist', 'maple-skills'), skillIds };

  // 1. 先同步 Canonical Store (~/.agents/skills/<id>)，保证全宿主共用单一权威源
  const canonicalSkills = {};
  const canonicalActions = [];
  for (const id of skillIds) {
    const srcSkill = path.join(ROOT, 'skills', id);
    const dstSkill = path.join(canonicalDir, id);
    const res = syncCanonicalSkill(srcSkill, dstSkill, { dryRun: opts.check });
    canonicalSkills[id] = { sha256: res.sha256, fileCount: res.fileCount };
    canonicalActions.push({ target: 'agents', id, tier: 0, mode: 'canonical', status: res.status, dst: dstSkill });
  }

  // 2. 按各宿主能力分层零拷贝投影（Tier 0 直读 / Tier 1 Junction·Symlink / Tier 2 Hardlink-Tree）
  const actions = [];
  const existingLock = readSkillsLock(canonicalDir);
  const lockTargets = { ...(existingLock?.targets || {}) };
  lockTargets.agents = {
    tier: 0,
    mode: 'canonical',
    path: canonicalDir,
    installedAt: new Date().toISOString(),
  };

  for (const spec of resolved.specs) {
    if (spec.id === 'agents') {
      actions.push({
        target: 'agents',
        tier: 0,
        mode: 'canonical',
        status: opts.check ? 'would-sync' : 'synced',
        dst: canonicalDir,
        count: skillIds.length,
        extraBytes: 0,
      });
      continue;
    }

    if (spec.tier === 0 && opts.mode === 'auto') {
      actions.push({
        target: spec.id,
        tier: 0,
        mode: 'native-canonical',
        status: opts.check ? 'would-use-canonical' : 'native-canonical',
        dst: canonicalDir,
        count: skillIds.length,
        extraBytes: 0,
      });
      lockTargets[spec.id] = {
        tier: 0,
        mode: 'native-canonical',
        path: canonicalDir,
        installedAt: new Date().toISOString(),
      };
      continue;
    }

    if (spec.kind === 'plugin-bundle') {
      const bundleDst = resolveTargetPath(spec, home);
      const skillsDstRoot = resolveTargetSkillsRoot(spec, home);
      let extraBytes = 0;
      let effectiveMode = opts.mode;

      if (!opts.check) {
        fs.mkdirSync(path.dirname(bundleDst), { recursive: true });
        if (opts.mode === 'copy') {
          removeEntrySafely(bundleDst);
          const copied = copyDirFiltered(buildInfo.distDir, bundleDst, { excludeFixtures: false });
          extraBytes = copied.bytes;
          effectiveMode = 'copy';
        } else {
          // 壳子元数据轻量写入 + skills/<id> 零拷贝投影到 Canonical Store
          removeEntrySafely(bundleDst);
          stagePluginShellFiles(ROOT, bundleDst);
          for (const id of skillIds) {
            const pRes = projectSkillToHost(path.join(canonicalDir, id), path.join(skillsDstRoot, id), spec, {
              mode: opts.mode,
              platform,
              dryRun: false,
              linkImpl,
              symlinkImpl,
            });
            extraBytes += pRes.extraBytes || 0;
            effectiveMode = pRes.effectiveMode;
          }
        }
      } else {
        effectiveMode = opts.mode === 'auto' ? (platform === 'win32' ? 'junction' : 'symlink') : opts.mode;
      }

      actions.push({
        target: spec.id,
        tier: spec.tier,
        mode: effectiveMode,
        status: opts.check ? 'would-install' : 'installed',
        dst: bundleDst,
        count: skillIds.length,
        extraBytes,
      });
      lockTargets[spec.id] = {
        tier: spec.tier,
        mode: effectiveMode,
        path: bundleDst,
        skillsRoot: skillsDstRoot,
        installedAt: new Date().toISOString(),
      };
      continue;
    }

    // Standard per-skill host directory (Tier 1 / Tier 2)
    const hostSkillsRoot = resolveTargetSkillsRoot(spec, home);
    let hostExtraBytes = 0;
    let lastEffectiveMode = opts.mode;
    for (const id of skillIds) {
      const pRes = projectSkillToHost(path.join(canonicalDir, id), path.join(hostSkillsRoot, id), spec, {
        mode: opts.mode,
        platform,
        dryRun: opts.check,
        linkImpl,
        symlinkImpl,
      });
      hostExtraBytes += pRes.extraBytes || 0;
      lastEffectiveMode = pRes.effectiveMode;
      actions.push({
        target: spec.id,
        id,
        tier: pRes.tier,
        mode: pRes.effectiveMode,
        status: pRes.status,
        dst: pRes.dst,
        extraBytes: pRes.extraBytes || 0,
        ...(pRes.fallbackReason ? { fallbackReason: pRes.fallbackReason } : {}),
      });
    }
    lockTargets[spec.id] = {
      tier: spec.tier,
      mode: lastEffectiveMode,
      path: hostSkillsRoot,
      extraBytes: hostExtraBytes,
      installedAt: new Date().toISOString(),
    };
  }

  let lockPath = null;
  if (!opts.check) {
    lockPath = writeSkillsLock(canonicalDir, {
      packageVersion: pkg.version,
      skills: canonicalSkills,
      targets: lockTargets,
    });
  }

  const totalExtraBytes = actions.reduce((acc, a) => acc + (a.extraBytes || 0), 0);
  const out = {
    ok: true,
    checkOnly: opts.check,
    mode: opts.mode,
    autoDetected: resolved.autoDetected,
    canonicalDir,
    lockPath,
    distDir: buildInfo.distDir,
    targets: resolved.specs.map((s) => s.id),
    skills: skillIds,
    totalExtraBytes,
    canonicalActions,
    actions,
  };

  if (!silent) {
    if (opts.json) {
      console.log(JSON.stringify(out, null, 2));
    } else {
      const styler = createStyler();
      console.log(renderStepHeading(1, 3, '同步 Canonical Store (~/.agents/skills)', styler));
      console.log(`  权威目录: ${canonicalDir} (${skillIds.length} skills)`);
      console.log(renderStepHeading(2, 3, opts.check ? '预演跨宿主零拷贝投影（未写盘）' : '按宿主能力分层零拷贝投影', styler));
      const summaryByTarget = new Map();
      for (const a of actions) {
        const cur = summaryByTarget.get(a.target) || { count: 0, mode: a.mode, tier: a.tier, status: a.status, dst: a.dst, extraBytes: 0 };
        cur.count += a.count || 1;
        cur.extraBytes += a.extraBytes || 0;
        summaryByTarget.set(a.target, cur);
      }
      for (const [targetId, info] of summaryByTarget.entries()) {
        console.log(`  [${String(info.status).toUpperCase()}] ${targetId} (Tier ${info.tier} · ${info.mode} · +${info.extraBytes} B) -> ${info.dst}`);
      }
      console.log(renderStepHeading(3, 3, '完成与下一步建议', styler));
      console.log(`  已接入 ${resolved.specs.length} 个目标（共支持 ${listSupportedAgentIds().length} 宿主，投影额外物理占用 ${totalExtraBytes} B）。`);
      console.log('  后续新增宿主或自愈断链: maple-skills relink');
      console.log('  核验跨宿主可发现性:     maple-skills discover --json');
      process.stdout.write(renderBrandFooter(pkg, { styler }));
    }
  }
  return out;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const res = runInstallPlugin(process.argv.slice(2));
  if (!res.ok) process.exit(1);
}
