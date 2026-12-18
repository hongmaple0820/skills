#!/usr/bin/env node
/**
 * 全局 Skills 目录无损可逆瘦身与精选归档工具（零依赖 ESM，Node >= 18）
 * 支持 --preset <agents|codex|migrated|all>，解决扁平全局/插件技能目录超过 150 个导致宿主上下文预算截断的问题。
 *
 * 用法：
 *   node scripts/curate-global-skills.mjs --status --preset all --scale-config <path/to/.scale/skills.json>
 *   node scripts/curate-global-skills.mjs --apply --preset all --scale-config <path/to/.scale/skills.json> [--dry-run] [--json]
 *   node scripts/curate-global-skills.mjs --restore <skill-name> [--preset <agents|codex|migrated|all>] [--json]
 *   node scripts/curate-global-skills.mjs --restore-all [--preset <agents|codex|migrated|all>] [--json]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CORE_WHITELIST = [
  'graphify',
  'memloom',
  'test-driven-development',
  'writing-plans',
  'executing-plans',
  'brainstorming',
  'git-commit',
  'git-worktree',
  'code-review',
  'skill-creator',
  'mcp-builder',
  'cloudflare',
  'wrangler',
  'agents-sdk',
  'durable-objects',
  'humanizer-zh',
  'remotion-video-creation',
  'video-editing',
  'feishu-doc',
  'feishu-chat-history',
  'feishu-send-file',
  'obsidian-markdown',
  'obsidian-cli'
];

const VERSIONED_SUFFIX_RE = /^(.+)-(\d+\.\d+\.\d+)$/;
const VALID_PRESETS = new Set(['agents', 'codex', 'migrated', 'all']);
const LOCK_BACKOFF_MS = [50, 150, 300, 600];

function getPresetMap(home = os.homedir()) {
  return {
    agents: {
      preset: 'agents',
      skillsDir: path.join(home, '.agents', 'skills'),
      archiveDir: path.join(home, '.agents', 'skills-archive')
    },
    codex: {
      preset: 'codex',
      skillsDir: path.join(home, '.codex', 'skills'),
      archiveDir: path.join(home, '.codex', 'skills-archive')
    },
    migrated: {
      preset: 'migrated',
      skillsDir: path.join(home, '.gemini', 'config', 'plugins', 'migrated-settings', 'skills'),
      archiveDir: path.join(home, '.gemini', 'config', 'plugins', 'migrated-settings', 'skills-archive')
    }
  };
}

function parseArgs(argv) {
  const opts = {
    mode: 'status',
    preset: '',
    restoreName: '',
    skillsDir: '',
    archiveDir: '',
    scaleConfig: '',
    dryRun: false,
    json: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--status') opts.mode = 'status';
    else if (a === '--apply') opts.mode = 'apply';
    else if (a === '--restore-all') opts.mode = 'restore-all';
    else if (a === '--restore' && argv[i + 1]) { opts.mode = 'restore'; opts.restoreName = argv[++i].trim(); }
    else if (a.startsWith('--restore=')) { opts.mode = 'restore'; opts.restoreName = a.slice('--restore='.length).trim(); }
    else if (a === '--preset' && argv[i + 1]) opts.preset = argv[++i].trim().toLowerCase();
    else if (a.startsWith('--preset=')) opts.preset = a.slice('--preset='.length).trim().toLowerCase();
    else if (a === '--skills-dir' && argv[i + 1]) opts.skillsDir = path.resolve(argv[++i]);
    else if (a.startsWith('--skills-dir=')) opts.skillsDir = path.resolve(a.slice('--skills-dir='.length));
    else if (a === '--archive-dir' && argv[i + 1]) opts.archiveDir = path.resolve(argv[++i]);
    else if (a.startsWith('--archive-dir=')) opts.archiveDir = path.resolve(a.slice('--archive-dir='.length));
    else if (a === '--scale-config' && argv[i + 1]) opts.scaleConfig = path.resolve(argv[++i]);
    else if (a.startsWith('--scale-config=')) opts.scaleConfig = path.resolve(a.slice('--scale-config='.length));
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
  }
  return opts;
}

function resolveTargets(opts) {
  const presets = getPresetMap();
  if (opts.preset && !VALID_PRESETS.has(opts.preset)) {
    throw new Error(`未知 --preset 值: ${opts.preset}（支持: agents | codex | migrated | all）`);
  }
  if (opts.preset === 'all') {
    if (opts.skillsDir || opts.archiveDir) {
      throw new Error('--preset all 不能与 --skills-dir / --archive-dir 同时使用');
    }
    return [presets.agents, presets.codex, presets.migrated];
  }
  const base = presets[opts.preset || 'agents'];
  return [{
    preset: opts.skillsDir ? 'custom' : base.preset,
    skillsDir: opts.skillsDir || base.skillsDir,
    archiveDir: opts.archiveDir || base.archiveDir
  }];
}

function loadScaleSkillRefs(explicitConfigPath) {
  let cfgPath = explicitConfigPath;
  if (!cfgPath) {
    const localCfg = path.join(__dirname, 'curate-global-skills.local.json');
    if (fs.existsSync(localCfg)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(localCfg, 'utf8'));
        if (parsed.scaleConfig) cfgPath = path.resolve(parsed.scaleConfig);
      } catch {}
    }
  }
  if (!cfgPath || !fs.existsSync(cfgPath)) return { cfgPath: cfgPath || '', refs: [] };
  const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const refs = new Set();
  for (const dom of Object.values(raw.domains || {})) {
    for (const id of dom.requiredSkills || []) refs.add(String(id).toLowerCase());
    for (const id of dom.recommendedSkills || []) refs.add(String(id).toLowerCase());
  }
  return { cfgPath, refs: [...refs].sort() };
}

function lstatOrNull(targetPath) {
  try {
    return fs.lstatSync(targetPath);
  } catch {
    return null;
  }
}

function isSkillEntry(entry) {
  return entry.isDirectory() || entry.isSymbolicLink();
}

function computePlan(skillsDir, scaleRefs) {
  if (!fs.existsSync(skillsDir)) {
    return { total: 0, keep: [], archive: [] };
  }
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter(isSkillEntry)
    .sort((a, b) => a.name.localeCompare(b.name));

  const nameSet = new Set(entries.map(e => e.name.toLowerCase()));
  const whitelistSet = new Set(CORE_WHITELIST.map(s => s.toLowerCase()));

  const keep = [];
  const archive = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      keep.push({ name: entry.name, reason: 'system-hidden' });
      continue;
    }
    const low = entry.name.toLowerCase();
    const vm = low.match(VERSIONED_SUFFIX_RE);
    const hasUnversionedSibling = Boolean(vm && nameSet.has(vm[1]));

    if (hasUnversionedSibling) {
      archive.push({ name: entry.name, reason: 'versioned-duplicate' });
      continue;
    }
    const matchesScale = scaleRefs.some(ref => low === ref || low.startsWith(`${ref}-`));
    if (matchesScale) {
      keep.push({ name: entry.name, reason: 'scale-config' });
      continue;
    }
    if (whitelistSet.has(low)) {
      keep.push({ name: entry.name, reason: 'core-whitelist' });
      continue;
    }
    archive.push({ name: entry.name, reason: 'non-curated' });
  }

  return { total: entries.length, keep, archive };
}

function sleepSyncMs(delayMs) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delayMs);
}

function withLockRetry(fn, allowSkipLocked = false) {
  for (let attempt = 0; attempt <= LOCK_BACKOFF_MS.length; attempt++) {
    try {
      return { ok: true, value: fn(), code: null };
    } catch (err) {
      const isLockErr = Boolean(err && (err.code === 'EPERM' || err.code === 'EBUSY'));
      if (isLockErr && attempt < LOCK_BACKOFF_MS.length) {
        sleepSyncMs(LOCK_BACKOFF_MS[attempt]);
        continue;
      }
      if (isLockErr && allowSkipLocked) {
        return { ok: false, value: null, code: err.code };
      }
      throw err;
    }
  }
  return { ok: false, value: null, code: 'EPERM' };
}

function removeRealDirSafely(dirPath) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const child = path.join(dirPath, entry.name);
    if (entry.isSymbolicLink()) {
      fs.unlinkSync(child);
    } else if (entry.isDirectory()) {
      removeRealDirSafely(child);
    } else {
      fs.unlinkSync(child);
    }
  }
  fs.rmdirSync(dirPath);
}

function removePathSafely(targetPath, allowSkipLocked = false) {
  const st = lstatOrNull(targetPath);
  if (!st) return { removed: true, code: null };
  const res = withLockRetry(() => {
    if (st.isSymbolicLink()) {
      fs.unlinkSync(targetPath);
    } else if (st.isDirectory()) {
      removeRealDirSafely(targetPath);
    } else {
      fs.unlinkSync(targetPath);
    }
  }, allowSkipLocked);
  return { removed: res.ok, code: res.code };
}

function copyAndRemoveRealDir(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcChild = path.join(srcDir, entry.name);
    const dstChild = path.join(dstDir, entry.name);
    if (entry.isSymbolicLink()) {
      const linkTarget = fs.readlinkSync(srcChild);
      fs.symlinkSync(linkTarget, dstChild, process.platform === 'win32' ? 'junction' : undefined);
      fs.unlinkSync(srcChild);
    } else if (entry.isDirectory()) {
      copyAndRemoveRealDir(srcChild, dstChild);
    } else {
      fs.copyFileSync(srcChild, dstChild);
      fs.unlinkSync(srcChild);
    }
  }
  fs.rmdirSync(srcDir);
}

function moveDirSafely(src, dst, allowSkipLocked = false) {
  let lastErr = null;
  for (let attempt = 0; attempt <= LOCK_BACKOFF_MS.length; attempt++) {
    try {
      fs.renameSync(src, dst);
      return { moved: true, code: null };
    } catch (err) {
      lastErr = err;
      if (err && err.code === 'EXDEV') break;
      const isLockErr = Boolean(err && (err.code === 'EPERM' || err.code === 'EBUSY'));
      if (isLockErr && attempt < LOCK_BACKOFF_MS.length) {
        sleepSyncMs(LOCK_BACKOFF_MS[attempt]);
        continue;
      }
      if (!isLockErr) throw err;
      break;
    }
  }

  const fallbackRes = withLockRetry(() => {
    const st = lstatOrNull(src);
    if (!st) return;
    if (st.isSymbolicLink()) {
      const linkTarget = fs.readlinkSync(src);
      fs.symlinkSync(linkTarget, dst, process.platform === 'win32' ? 'junction' : undefined);
      fs.unlinkSync(src);
      return;
    }
    if (st.isDirectory()) {
      copyAndRemoveRealDir(src, dst);
      return;
    }
    fs.copyFileSync(src, dst);
    fs.unlinkSync(src);
  }, allowSkipLocked);

  if (fallbackRes.ok) return { moved: true, code: null };
  return { moved: false, code: fallbackRes.code || (lastErr && lastErr.code) || 'EPERM' };
}

function isValidSkillName(name) {
  return Boolean(name) && name !== '.' && name !== '..' && !name.includes('/') && !name.includes('\\');
}

function runRestoreSingle(target, restoreName, dryRun) {
  const src = path.join(target.archiveDir, restoreName);
  const dst = path.join(target.skillsDir, restoreName);
  if (!lstatOrNull(src)) {
    return { ok: false, found: false, preset: target.preset, error: `归档中未找到技能: ${src}`, dst };
  }
  if (lstatOrNull(dst)) {
    return { ok: false, found: true, preset: target.preset, error: `目标技能目录已存在: ${dst}`, dst };
  }
  if (!dryRun) {
    fs.mkdirSync(target.skillsDir, { recursive: true });
    moveDirSafely(src, dst, false);
  }
  return { ok: true, found: true, preset: target.preset, restored: restoreName, dryRun, src, dst };
}

function runRestoreAllForTarget(target, dryRun) {
  const restored = [];
  const skipped = [];
  if (fs.existsSync(target.archiveDir)) {
    for (const entry of fs.readdirSync(target.archiveDir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || !isSkillEntry(entry)) continue;
      const src = path.join(target.archiveDir, entry.name);
      const dst = path.join(target.skillsDir, entry.name);
      if (lstatOrNull(dst)) {
        skipped.push(entry.name);
        continue;
      }
      if (!dryRun) {
        fs.mkdirSync(target.skillsDir, { recursive: true });
        moveDirSafely(src, dst, false);
      }
      restored.push(entry.name);
    }
  }
  return {
    ok: true,
    mode: 'restore-all',
    preset: target.preset,
    skillsDir: target.skillsDir,
    archiveDir: target.archiveDir,
    count: restored.length,
    skippedExistingCount: skipped.length,
    dryRun,
    restored
  };
}

function curateTarget(target, mode, dryRun, cfgPath, refs) {
  const plan = computePlan(target.skillsDir, refs);
  const skippedLocked = [];
  const movedThisRun = [];
  const dedupedThisRun = [];

  if (mode === 'apply' && !dryRun && plan.archive.length > 0) {
    fs.mkdirSync(target.archiveDir, { recursive: true });
    const duplicatesDir = path.join(target.archiveDir, '.duplicates');

    for (const item of plan.archive) {
      const src = path.join(target.skillsDir, item.name);
      const dst = path.join(target.archiveDir, item.name);
      let destPath = dst;
      let isDuplicateSync = false;

      if (lstatOrNull(dst)) {
        isDuplicateSync = true;
        fs.mkdirSync(duplicatesDir, { recursive: true });
        destPath = path.join(duplicatesDir, item.name);
        if (lstatOrNull(destPath)) {
          const rmRes = removePathSafely(destPath, true);
          if (!rmRes.removed) {
            skippedLocked.push({ name: item.name, code: rmRes.code, preset: target.preset });
            continue;
          }
        }
      }

      const res = moveDirSafely(src, destPath, true);
      if (res.moved) {
        movedThisRun.push(item.name);
        if (isDuplicateSync) dedupedThisRun.push(item.name);
      } else {
        skippedLocked.push({ name: item.name, code: res.code, preset: target.preset });
      }
    }

    const allArchivedDirs = fs.readdirSync(target.archiveDir, { withFileTypes: true })
      .filter(e => !e.name.startsWith('.') && isSkillEntry(e))
      .map(e => e.name)
      .sort();

    const manifest = {
      schemaVersion: '1.1.0',
      preset: target.preset,
      skillsDir: target.skillsDir,
      archiveDir: target.archiveDir,
      scaleConfig: cfgPath || null,
      keptCount: plan.keep.length,
      archivedCount: allArchivedDirs.length,
      movedThisRunCount: movedThisRun.length,
      dedupedThisRunCount: dedupedThisRun.length,
      skippedLockedCount: skippedLocked.length,
      kept: plan.keep,
      skippedLocked,
      archived: allArchivedDirs
    };
    fs.writeFileSync(path.join(target.archiveDir, 'archive-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  const remainingActive = fs.existsSync(target.skillsDir)
    ? fs.readdirSync(target.skillsDir, { withFileTypes: true }).filter(isSkillEntry).length
    : 0;
  const totalArchived = fs.existsSync(target.archiveDir)
    ? fs.readdirSync(target.archiveDir, { withFileTypes: true }).filter(e => !e.name.startsWith('.') && isSkillEntry(e)).length
    : 0;

  return {
    ok: skippedLocked.length === 0,
    mode,
    preset: target.preset,
    dryRun,
    skillsDir: target.skillsDir,
    archiveDir: target.archiveDir,
    scaleConfig: cfgPath || null,
    totalBefore: plan.total,
    activeAfter: dryRun ? plan.keep.length : remainingActive,
    keptCount: plan.keep.length,
    archivedCount: dryRun ? plan.archive.length : totalArchived,
    movedThisRunCount: movedThisRun.length,
    dedupedThisRunCount: dedupedThisRun.length,
    skippedLocked,
    kept: plan.keep.map(k => k.name)
  };
}

function fail(opts, message) {
  if (opts.json) console.log(JSON.stringify({ ok: false, error: message }, null, 2));
  else console.error(`[ERROR] ${message}`);
  process.exit(1);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/curate-global-skills.mjs [--status|--apply|--restore <name>|--restore-all] [--preset agents|codex|migrated|all] [--scale-config <path>] [--dry-run] [--json]');
    return;
  }

  let targets;
  try {
    targets = resolveTargets(opts);
  } catch (err) {
    fail(opts, err.message);
    return;
  }

  const isMulti = opts.preset === 'all';

  if (opts.mode === 'restore') {
    if (!isValidSkillName(opts.restoreName)) {
      fail(opts, `非法技能名称: ${opts.restoreName}`);
      return;
    }
    if (!isMulti) {
      const r = runRestoreSingle(targets[0], opts.restoreName, opts.dryRun);
      if (!r.ok) fail(opts, r.error);
      const res = { ok: true, mode: 'restore', preset: r.preset, restored: r.restored, dryRun: opts.dryRun, dst: r.dst };
      console.log(opts.json ? JSON.stringify(res, null, 2) : `✓ 已恢复 ${r.restored} -> ${r.dst}`);
      return;
    }
    const perTarget = targets.map(t => runRestoreSingle(t, opts.restoreName, opts.dryRun));
    const foundTargets = perTarget.filter(r => r.found);
    if (foundTargets.length === 0) {
      fail(opts, `归档中未找到技能: ${opts.restoreName}`);
      return;
    }
    const failedTargets = foundTargets.filter(r => !r.ok);
    if (failedTargets.length > 0) {
      fail(opts, failedTargets.map(f => `[${f.preset}] ${f.error}`).join('; '));
      return;
    }
    const res = {
      ok: true,
      mode: 'restore',
      preset: 'all',
      restored: opts.restoreName,
      dryRun: opts.dryRun,
      restoredTargets: foundTargets.map(r => ({ preset: r.preset, dst: r.dst }))
    };
    console.log(opts.json ? JSON.stringify(res, null, 2) : `✓ 已在 ${foundTargets.length} 个目录恢复 ${opts.restoreName}`);
    return;
  }

  if (opts.mode === 'restore-all') {
    if (!isMulti) {
      const r = runRestoreAllForTarget(targets[0], opts.dryRun);
      console.log(opts.json ? JSON.stringify(r, null, 2) : `✓ [${r.preset}] 已恢复 ${r.count} 个归档技能`);
      return;
    }
    const results = targets.map(t => runRestoreAllForTarget(t, opts.dryRun));
    const totalCount = results.reduce((sum, r) => sum + r.count, 0);
    const out = { ok: true, mode: 'restore-all', preset: 'all', count: totalCount, dryRun: opts.dryRun, targets: results };
    console.log(opts.json ? JSON.stringify(out, null, 2) : `✓ [all] 共恢复 ${totalCount} 个归档技能`);
    return;
  }

  const { cfgPath, refs } = loadScaleSkillRefs(opts.scaleConfig);

  if (!isMulti) {
    const out = curateTarget(targets[0], opts.mode, opts.dryRun, cfgPath, refs);
    if (opts.json) {
      console.log(JSON.stringify(out, null, 2));
    } else {
      console.log(`\n=== 全局 Skills 精选与瘦身 (${opts.mode}${opts.dryRun ? ' dry-run' : ''}) [${out.preset}] ===`);
      console.log(`目录: ${out.skillsDir} | 活跃: ${out.activeAfter} · 归档: ${out.archivedCount} · 锁定跳过: ${out.skippedLocked.length}`);
      if (out.skippedLocked.length) console.log(`跳过目录: ${out.skippedLocked.map(x => `${x.name}(${x.code})`).join(', ')}`);
      console.log(`归档路径: ${out.archiveDir}\n`);
    }
    return;
  }

  const results = targets.map(t => curateTarget(t, opts.mode, opts.dryRun, cfgPath, refs));
  const allSkippedLocked = results.flatMap(r => r.skippedLocked);
  const out = {
    ok: allSkippedLocked.length === 0,
    mode: opts.mode,
    preset: 'all',
    dryRun: opts.dryRun,
    scaleConfig: cfgPath || null,
    totalBefore: results.reduce((s, r) => s + r.totalBefore, 0),
    activeAfter: results.reduce((s, r) => s + r.activeAfter, 0),
    keptCount: results.reduce((s, r) => s + r.keptCount, 0),
    archivedCount: results.reduce((s, r) => s + r.archivedCount, 0),
    movedThisRunCount: results.reduce((s, r) => s + r.movedThisRunCount, 0),
    dedupedThisRunCount: results.reduce((s, r) => s + r.dedupedThisRunCount, 0),
    skippedLocked: allSkippedLocked,
    targets: results
  };

  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`\n=== 全局 Skills 精选与瘦身 (${opts.mode}${opts.dryRun ? ' dry-run' : ''}) [all] ===`);
    for (const r of results) {
      console.log(`- [${r.preset}] ${r.skillsDir}: 瘦身前 ${r.totalBefore} -> 活跃 ${r.activeAfter} · 归档 ${r.archivedCount} · 本次移动 ${r.movedThisRunCount} (重复隔离 ${r.dedupedThisRunCount}) · 锁定跳过 ${r.skippedLocked.length}`);
    }
    console.log('');
  }
}

main();
