#!/usr/bin/env node
/**
 * 全局 ~/.agents/skills 目录无损可逆瘦身与精选归档工具（零依赖 ESM，Node >= 18）
 * 解决扁平全局技能目录超过 150 个导致宿主上下文预算截断的问题。
 *
 * 用法：
 *   node scripts/curate-global-skills.mjs --status --scale-config <path/to/.scale/skills.json>
 *   node scripts/curate-global-skills.mjs --apply --scale-config <path/to/.scale/skills.json> [--dry-run] [--json]
 *   node scripts/curate-global-skills.mjs --restore <skill-name> [--json]
 *   node scripts/curate-global-skills.mjs --restore-all [--json]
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

function parseArgs(argv) {
  const home = os.homedir();
  const opts = {
    mode: 'status',
    restoreName: '',
    skillsDir: path.join(home, '.agents', 'skills'),
    archiveDir: path.join(home, '.agents', 'skills-archive'),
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
    else if (a === '--skills-dir' && argv[i + 1]) opts.skillsDir = path.resolve(argv[++i]);
    else if (a === '--archive-dir' && argv[i + 1]) opts.archiveDir = path.resolve(argv[++i]);
    else if (a === '--scale-config' && argv[i + 1]) opts.scaleConfig = path.resolve(argv[++i]);
    else if (a.startsWith('--scale-config=')) opts.scaleConfig = path.resolve(a.slice('--scale-config='.length));
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--json') opts.json = true;
  }
  return opts;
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

function computePlan(skillsDir, scaleRefs) {
  if (!fs.existsSync(skillsDir)) {
    return { total: 0, keep: [], archive: [] };
  }
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter(e => e.isDirectory() || e.isSymbolicLink())
    .sort((a, b) => a.name.localeCompare(b.name));

  const nameSet = new Set(entries.map(e => e.name.toLowerCase()));
  const whitelistSet = new Set(CORE_WHITELIST.map(s => s.toLowerCase()));

  const keep = [];
  const archive = [];

  for (const entry of entries) {
    const low = entry.name.toLowerCase();
    const vm = low.match(VERSIONED_SUFFIX_RE);
    const hasUnversionedSibling = Boolean(vm && nameSet.has(vm[1]));

    if (entry.isSymbolicLink()) {
      keep.push({ name: entry.name, reason: 'symlink' });
      continue;
    }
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

function moveDirSafely(src, dst, allowSkipLocked = false) {
  const backoff = [50, 150, 300];
  for (let attempt = 0; attempt <= backoff.length; attempt++) {
    try {
      fs.renameSync(src, dst);
      return { moved: true, code: null };
    } catch (err) {
      if (err && err.code === 'EXDEV') {
        fs.cpSync(src, dst, { recursive: true });
        fs.rmSync(src, { recursive: true, force: true });
        return { moved: true, code: null };
      }
      const isLockErr = Boolean(err && (err.code === 'EPERM' || err.code === 'EBUSY'));
      if (isLockErr && attempt < backoff.length) {
        sleepSyncMs(backoff[attempt]);
        continue;
      }
      if (isLockErr && allowSkipLocked) {
        return { moved: false, code: err.code };
      }
      throw err;
    }
  }
  return { moved: false, code: 'EPERM' };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node scripts/curate-global-skills.mjs [--status|--apply|--restore <name>|--restore-all] [--scale-config <path>] [--dry-run] [--json]');
    return;
  }

  if (opts.mode === 'restore') {
    const src = path.join(opts.archiveDir, opts.restoreName);
    const dst = path.join(opts.skillsDir, opts.restoreName);
    if (!fs.existsSync(src)) {
      const msg = `归档中未找到技能: ${src}`;
      if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
      else console.error(`[ERROR] ${msg}`);
      process.exit(1);
    }
    if (!opts.dryRun) {
      fs.mkdirSync(opts.skillsDir, { recursive: true });
      if (fs.existsSync(dst)) {
        const msg = `目标技能目录已存在: ${dst}`;
        if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
        else console.error(`[ERROR] ${msg}`);
        process.exit(1);
      }
      moveDirSafely(src, dst);
    }
    const res = { ok: true, mode: 'restore', restored: opts.restoreName, dryRun: opts.dryRun, dst };
    console.log(opts.json ? JSON.stringify(res, null, 2) : `✓ 已恢复 ${opts.restoreName} -> ${dst}`);
    return;
  }

  if (opts.mode === 'restore-all') {
    const restored = [];
    if (fs.existsSync(opts.archiveDir)) {
      for (const entry of fs.readdirSync(opts.archiveDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const src = path.join(opts.archiveDir, entry.name);
        const dst = path.join(opts.skillsDir, entry.name);
        if (fs.existsSync(dst)) continue;
        if (!opts.dryRun) {
          fs.mkdirSync(opts.skillsDir, { recursive: true });
          moveDirSafely(src, dst);
        }
        restored.push(entry.name);
      }
    }
    const res = { ok: true, mode: 'restore-all', count: restored.length, dryRun: opts.dryRun, restored };
    console.log(opts.json ? JSON.stringify(res, null, 2) : `✓ 已恢复 ${restored.length} 个归档技能`);
    return;
  }

  const { cfgPath, refs } = loadScaleSkillRefs(opts.scaleConfig);
  const plan = computePlan(opts.skillsDir, refs);

  const skippedLocked = [];
  const movedThisRun = [];

  if (opts.mode === 'apply' && !opts.dryRun) {
    fs.mkdirSync(opts.archiveDir, { recursive: true });
    for (const item of plan.archive) {
      const src = path.join(opts.skillsDir, item.name);
      const dst = path.join(opts.archiveDir, item.name);
      if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
      const res = moveDirSafely(src, dst, true);
      if (res.moved) {
        movedThisRun.push(item.name);
      } else {
        skippedLocked.push({ name: item.name, code: res.code });
      }
    }
    const allArchivedDirs = fs.readdirSync(opts.archiveDir, { withFileTypes: true })
      .filter(e => e.isDirectory())
      .map(e => e.name)
      .sort();
    const manifest = {
      schemaVersion: '1.0.0',
      skillsDir: opts.skillsDir,
      archiveDir: opts.archiveDir,
      scaleConfig: cfgPath || null,
      keptCount: plan.keep.length,
      archivedCount: allArchivedDirs.length,
      movedThisRunCount: movedThisRun.length,
      skippedLockedCount: skippedLocked.length,
      kept: plan.keep,
      skippedLocked,
      archived: allArchivedDirs
    };
    fs.writeFileSync(path.join(opts.archiveDir, 'archive-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  const remainingActive = fs.existsSync(opts.skillsDir)
    ? fs.readdirSync(opts.skillsDir, { withFileTypes: true }).filter(e => e.isDirectory() || e.isSymbolicLink()).length
    : 0;
  const totalArchived = fs.existsSync(opts.archiveDir)
    ? fs.readdirSync(opts.archiveDir, { withFileTypes: true }).filter(e => e.isDirectory()).length
    : 0;

  const out = {
    ok: true,
    mode: opts.mode,
    dryRun: opts.dryRun,
    skillsDir: opts.skillsDir,
    archiveDir: opts.archiveDir,
    scaleConfig: cfgPath || null,
    totalBefore: plan.total,
    activeAfter: opts.dryRun ? plan.keep.length : remainingActive,
    keptCount: plan.keep.length,
    archivedCount: opts.dryRun ? plan.archive.length : totalArchived,
    movedThisRunCount: movedThisRun.length,
    skippedLocked,
    kept: plan.keep.map(k => k.name)
  };
  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`\n=== 全局 Skills 精选与瘦身 (${opts.mode}${opts.dryRun ? ' dry-run' : ''}) ===`);
    console.log(`目录: ${opts.skillsDir} | 活跃: ${out.activeAfter} · 归档: ${out.archivedCount} · 锁定跳过: ${skippedLocked.length}`);
    if (skippedLocked.length) console.log(`跳过目录: ${skippedLocked.map(x => `${x.name}(${x.code})`).join(', ')}`);
    console.log(`归档路径: ${opts.archiveDir}\n`);
  }
}

main();
