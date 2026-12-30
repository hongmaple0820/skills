#!/usr/bin/env node
/**
 * 幂等自愈并重建跨宿主零拷贝技能投影（零 npm 依赖 ESM，Node >= 18）
 *
 * 适用场景：
 *   - 新安装了 Cursor / Windsurf / Claude Code / Codex / ZCode 等新 AI 宿主后一键同步；
 *   - 原有软链接/目录联接断链、漂移或被宿主覆盖后从 Canonical Store (~/.agents/skills) 原地修复；
 *   - 不重复复制实体文件，严格按 Tier 0/1/2 策略执行。
 *
 * 用法：
 *   node scripts/relink-skills.mjs [--target detected|all|<agent,...>] [--mode auto|link|hardlink|copy] [--check|--dry-run] [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  inspectMaterializedSkill,
  listSupportedAgentIds,
  projectSkillToHost,
  readSkillsLock,
  resolveCanonicalSkillsDir,
  resolveTargetPath,
  resolveTargetSkillsRoot,
  resolveTargetSpecs,
  syncCanonicalSkill,
  VALID_MATERIALIZE_MODES,
  writeSkillsLock,
} from './lib/agent-matrix.mjs';
import { createStyler, renderBrandFooter, renderStepHeading } from './lib/cli-ux.mjs';
import { runInstallPlugin } from './install-plugin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

export function parseRelinkArgs(argv) {
  const opts = {
    targets: [],
    mode: 'auto',
    homeDir: '',
    canonicalDir: '',
    dryRun: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--dry-run' || a === '--check') opts.dryRun = true;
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

export function runRelink(
  argv = process.argv.slice(2),
  { homeDir: overrideHomeDir, platform = process.platform, linkImpl, symlinkImpl, silent = false } = {},
) {
  const opts = parseRelinkArgs(argv);
  if (opts.help) {
    if (!silent) {
      console.log(
        `用法: maple-skills relink [--target detected|all|<agent,...>] [--mode auto|link|hardlink|copy] [--dry-run] [--json]\n` +
          `说明: 从 Canonical Store (~/.agents/skills) 幂等自愈并重建所有已探测宿主的零拷贝技能投影。`,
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
      if (opts.json) console.log(JSON.stringify({ ok: false, error: err }));
      else console.error(`[ERROR] ${err}`);
    }
    return { ok: false, error: err };
  }

  const activeSkills = (catalog.skills || []).filter((s) => s.status === 'active');
  const skillIds = activeSkills.map((s) => s.id);
  const existingLock = readSkillsLock(canonicalDir);
  const lockSkills = { ...(existingLock?.skills || {}) };
  const lockTargets = { ...(existingLock?.targets || {}) };

  let canonicalRepaired = 0;
  for (const id of skillIds) {
    const srcSkill = path.join(ROOT, 'skills', id);
    const dstSkill = path.join(canonicalDir, id);
    const syncRes = syncCanonicalSkill(srcSkill, dstSkill, { dryRun: opts.dryRun });
    if (syncRes.status !== 'up-to-date') canonicalRepaired += 1;
    lockSkills[id] = { sha256: syncRes.sha256, fileCount: syncRes.fileCount };
  }

  const repaired = [];
  const intact = [];
  for (const spec of resolved.specs) {
    if (spec.id === 'agents') continue;
    if (spec.tier === 0 && opts.mode === 'auto') {
      intact.push({ target: spec.id, tier: 0, kind: 'native-canonical', count: skillIds.length });
      lockTargets[spec.id] = { tier: 0, mode: 'native-canonical', path: canonicalDir, installedAt: new Date().toISOString() };
      continue;
    }

    if (spec.kind === 'plugin-bundle') {
      const bundleDst = resolveTargetPath(spec, home);
      const skillsRoot = resolveTargetSkillsRoot(spec, home);
      const missingMeta = !fs.existsSync(path.join(bundleDst, 'plugin.json'));
      const unhealthy = skillIds.some((id) => !inspectMaterializedSkill(path.join(canonicalDir, id), path.join(skillsRoot, id), spec, { platform }).healthy);
      if (missingMeta || unhealthy) {
        if (!opts.dryRun) {
          runInstallPlugin(['--target', spec.id, '--mode', opts.mode, '--home', home, '--canonical-dir', canonicalDir, '--json'], {
            homeDir: home,
            platform,
            linkImpl,
            symlinkImpl,
            silent: true,
          });
        }
        repaired.push({ target: spec.id, tier: spec.tier, reason: missingMeta ? 'missing-plugin-meta' : 'drifted-skills', status: opts.dryRun ? 'would-repair' : 'repaired', dst: bundleDst });
      } else {
        intact.push({ target: spec.id, tier: spec.tier, kind: 'plugin-bundle', count: skillIds.length });
      }
      continue;
    }

    const hostSkillsRoot = resolveTargetSkillsRoot(spec, home);
    let repairedCount = 0;
    let lastMode = opts.mode;
    for (const id of skillIds) {
      const canonicalSkill = path.join(canonicalDir, id);
      const targetSkill = path.join(hostSkillsRoot, id);
      const insp = inspectMaterializedSkill(canonicalSkill, targetSkill, spec, { platform });
      const modeMatches =
        opts.mode === 'auto'
          ? insp.healthy
          : (opts.mode === 'copy' && insp.kind === 'copy' && insp.healthy) ||
            (opts.mode === 'hardlink' && insp.kind === 'hardlink-tree' && insp.healthy) ||
            (opts.mode === 'link' && (insp.kind === 'junction' || insp.kind === 'symlink') && insp.healthy);

      if (modeMatches) {
        intact.push({ target: spec.id, id, tier: spec.tier, kind: insp.kind });
        lastMode = insp.kind;
        continue;
      }

      const pRes = projectSkillToHost(canonicalSkill, targetSkill, spec, {
        mode: opts.mode,
        platform,
        dryRun: opts.dryRun,
        linkImpl,
        symlinkImpl,
      });
      repairedCount += 1;
      lastMode = pRes.effectiveMode;
      repaired.push({
        target: spec.id,
        id,
        tier: pRes.tier,
        previousReason: insp.reason,
        mode: pRes.effectiveMode,
        status: pRes.status,
        dst: pRes.dst,
      });
    }
    if (repairedCount > 0 || !lockTargets[spec.id]) {
      lockTargets[spec.id] = { tier: spec.tier, mode: lastMode, path: hostSkillsRoot, installedAt: new Date().toISOString() };
    }
  }

  let lockPath = null;
  if (!opts.dryRun) {
    lockPath = writeSkillsLock(canonicalDir, {
      packageVersion: pkg.version,
      skills: lockSkills,
      targets: lockTargets,
    });
  }

  const report = {
    ok: true,
    dryRun: opts.dryRun,
    mode: opts.mode,
    canonicalDir,
    lockPath,
    targets: resolved.specs.map((s) => s.id),
    canonicalRepaired,
    repairedCount: repaired.length,
    intactCount: intact.length,
    repaired,
    intact,
  };

  if (!silent) {
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const styler = createStyler();
      console.log(renderStepHeading(1, 2, opts.dryRun ? '预演跨宿主技能链接自愈' : '执行跨宿主技能链接自愈', styler));
      console.log(`  Canonical Store: ${canonicalDir} (更新 ${canonicalRepaired} 项)`);
      console.log(`  目标宿主 (${report.targets.length}): ${report.targets.join(', ')}`);
      console.log(renderStepHeading(2, 2, '自愈汇总', styler));
      console.log(`  ✓ 正常跳过: ${intact.length} 项 · ${opts.dryRun ? '待修复' : '已修复'}: ${repaired.length} 项`);
      for (const r of repaired.slice(0, 12)) {
        console.log(`    - ${r.target}${r.id ? `/${r.id}` : ''}: ${r.previousReason || r.reason} -> ${r.status} (${r.mode || 'bundle'})`);
      }
      if (repaired.length > 12) console.log(`    … 另有 ${repaired.length - 12} 项`);
      process.stdout.write(renderBrandFooter(pkg, { styler }));
    }
  }
  return report;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const res = runRelink(process.argv.slice(2));
  if (!res.ok) process.exit(1);
}
